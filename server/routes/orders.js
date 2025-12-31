import express from 'express';
import { query, transaction } from '../db.js';

const router = express.Router();

// GET /api/orders - 주문 목록 조회
router.get('/', async (req, res) => {
  try {
    const { status, limit = 50, offset = 0 } = req.query;

    let queryText = `
      SELECT 
        o.id,
        o.order_time,
        o.status,
        o.total_amount,
        o.created_at,
        o.updated_at
      FROM orders o
    `;
    const queryParams = [];

    if (status) {
      queryText += ' WHERE o.status = $1';
      queryParams.push(status);
      queryText += ` ORDER BY o.order_time DESC LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}`;
      queryParams.push(parseInt(limit), parseInt(offset));
    } else {
      queryText += ` ORDER BY o.order_time DESC LIMIT $1 OFFSET $2`;
      queryParams.push(parseInt(limit), parseInt(offset));
    }

    const ordersResult = await query(queryText, queryParams);

    // 각 주문의 항목 조회
    const orders = [];
    for (const order of ordersResult.rows) {
      const itemsResult = await query(`
        SELECT 
          oi.menu_id as "menuId",
          m.name as "menuName",
          oi.quantity,
          oi.item_price as price
        FROM order_items oi
        JOIN menus m ON oi.menu_id = m.id
        WHERE oi.order_id = $1
      `, [order.id]);

      orders.push({
        id: order.id,
        orderTime: order.order_time,
        status: order.status,
        totalAmount: order.total_amount,
        items: itemsResult.rows
      });
    }

    // 전체 주문 수 조회 (페이지네이션용)
    const countResult = await query(
      status 
        ? 'SELECT COUNT(*) FROM orders WHERE status = $1'
        : 'SELECT COUNT(*) FROM orders',
      status ? [status] : []
    );

    res.json({
      success: true,
      data: orders,
      pagination: {
        total: parseInt(countResult.rows[0].count),
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (error) {
    console.error('주문 목록 조회 오류:', error);
    res.status(500).json({
      success: false,
      error: '주문 목록 조회에 실패했습니다.'
    });
  }
});

// GET /api/orders/statistics - 주문 통계 조회 (구체적인 라우트를 동적 라우트보다 먼저 정의)
router.get('/statistics', async (req, res) => {
  try {
    const result = await query(`
      SELECT 
        COUNT(*) FILTER (WHERE status = 'received') as "receivedOrders",
        COUNT(*) FILTER (WHERE status = 'in_progress') as "inProgressOrders",
        COUNT(*) FILTER (WHERE status = 'completed') as "completedOrders",
        COUNT(*) as "totalOrders"
      FROM orders
    `);

    const stats = result.rows[0];

    res.json({
      success: true,
      data: {
        totalOrders: parseInt(stats.totalOrders),
        receivedOrders: parseInt(stats.receivedOrders),
        inProgressOrders: parseInt(stats.inProgressOrders),
        completedOrders: parseInt(stats.completedOrders)
      }
    });
  } catch (error) {
    console.error('주문 통계 조회 오류:', error);
    res.status(500).json({
      success: false,
      error: '주문 통계 조회에 실패했습니다.'
    });
  }
});

// GET /api/orders/:orderId - 주문 상세 조회
router.get('/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;

    // 주문 정보 조회
    const orderResult = await query(`
      SELECT 
        id,
        order_time,
        status,
        total_amount
      FROM orders
      WHERE id = $1
    `, [orderId]);

    if (orderResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: '주문을 찾을 수 없습니다.'
      });
    }

    const order = orderResult.rows[0];

    // 주문 항목 조회
    const itemsResult = await query(`
      SELECT 
        oi.menu_id as "menuId",
        m.name as "menuName",
        oi.quantity,
        oi.item_price as "itemPrice"
      FROM order_items oi
      JOIN menus m ON oi.menu_id = m.id
      WHERE oi.order_id = $1
    `, [orderId]);

    // 각 주문 항목의 옵션 조회
    const items = [];
    for (const item of itemsResult.rows) {
      const orderItemResult = await query(`
        SELECT oi.id
        FROM order_items oi
        WHERE oi.order_id = $1 AND oi.menu_id = $2 AND oi.quantity = $3
        LIMIT 1
      `, [orderId, item.menuId, item.quantity]);

      if (orderItemResult.rows.length > 0) {
        const orderItemId = orderItemResult.rows[0].id;
        const optionsResult = await query(`
          SELECT 
            o.id,
            o.name,
            o.price
          FROM order_item_options oio
          JOIN options o ON oio.option_id = o.id
          WHERE oio.order_item_id = $1
        `, [orderItemId]);

        items.push({
          menuId: item.menuId,
          menuName: item.menuName,
          quantity: item.quantity,
          itemPrice: item.itemPrice,
          options: optionsResult.rows
        });
      } else {
        items.push({
          menuId: item.menuId,
          menuName: item.menuName,
          quantity: item.quantity,
          itemPrice: item.itemPrice,
          options: []
        });
      }
    }

    res.json({
      success: true,
      data: {
        id: order.id,
        orderTime: order.order_time,
        status: order.status,
        totalAmount: order.total_amount,
        items: items
      }
    });
  } catch (error) {
    console.error('주문 상세 조회 오류:', error);
    res.status(500).json({
      success: false,
      error: '주문 조회에 실패했습니다.'
    });
  }
});

// POST /api/orders - 주문 생성
router.post('/', async (req, res) => {
  try {
    const { items, totalAmount } = req.body;

    // 유효성 검증
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        error: '주문 항목이 필요합니다.'
      });
    }

    if (!totalAmount || totalAmount <= 0) {
      return res.status(400).json({
        success: false,
        error: '유효한 총 금액이 필요합니다.'
      });
    }

    // 재고 확인 및 주문 생성 (트랜잭션)
    const result = await transaction(async (client) => {
      // 재고 확인
      for (const item of items) {
        const menuResult = await client.query(
          'SELECT stock FROM menus WHERE id = $1',
          [item.menuId]
        );

        if (menuResult.rows.length === 0) {
          throw new Error(`메뉴 ID ${item.menuId}를 찾을 수 없습니다.`);
        }

        const currentStock = menuResult.rows[0].stock;
        if (currentStock < item.quantity) {
          throw new Error(`재고가 부족합니다. 메뉴 ID: ${item.menuId}, 요청 수량: ${item.quantity}, 현재 재고: ${currentStock}`);
        }
      }

      // 주문 생성
      const orderResult = await client.query(`
        INSERT INTO orders (order_time, status, total_amount)
        VALUES (CURRENT_TIMESTAMP, 'received', $1)
        RETURNING id, order_time, status, total_amount
      `, [totalAmount]);

      const order = orderResult.rows[0];

      // 주문 항목 생성 및 재고 감소
      for (const item of items) {
        // 메뉴 가격 조회
        const menuResult = await client.query(
          'SELECT price FROM menus WHERE id = $1',
          [item.menuId]
        );
        const menuPrice = menuResult.rows[0].price;

        // 옵션 가격 합계 계산
        let optionPriceSum = 0;
        if (item.selectedOptions && item.selectedOptions.length > 0) {
          const optionsResult = await client.query(`
            SELECT SUM(price) as total
            FROM options
            WHERE id = ANY($1::int[])
          `, [item.selectedOptions]);
          optionPriceSum = parseInt(optionsResult.rows[0].total) || 0;
        }

        // 주문 항목 가격 계산
        const itemPrice = (menuPrice + optionPriceSum) * item.quantity;

        // 주문 항목 생성
        const orderItemResult = await client.query(`
          INSERT INTO order_items (order_id, menu_id, quantity, item_price)
          VALUES ($1, $2, $3, $4)
          RETURNING id
        `, [order.id, item.menuId, item.quantity, itemPrice]);

        const orderItemId = orderItemResult.rows[0].id;

        // 주문 항목 옵션 생성
        if (item.selectedOptions && item.selectedOptions.length > 0) {
          for (const optionId of item.selectedOptions) {
            await client.query(`
              INSERT INTO order_item_options (order_item_id, option_id)
              VALUES ($1, $2)
            `, [orderItemId, optionId]);
          }
        }

        // 재고 감소
        await client.query(`
          UPDATE menus
          SET stock = stock - $1
          WHERE id = $2
        `, [item.quantity, item.menuId]);
      }

      return order;
    });

    res.json({
      success: true,
      data: {
        orderId: result.id,
        orderTime: result.order_time,
        status: result.status,
        totalAmount: result.total_amount
      }
    });
  } catch (error) {
    console.error('주문 생성 오류:', error);
    
    if (error.message.includes('재고가 부족합니다')) {
      const match = error.message.match(/메뉴 ID: (\d+), 요청 수량: (\d+), 현재 재고: (\d+)/);
      if (match) {
        return res.status(400).json({
          success: false,
          error: '재고가 부족합니다.',
          menuId: parseInt(match[1]),
          availableStock: parseInt(match[3])
        });
      }
    }

    res.status(500).json({
      success: false,
      error: error.message || '주문 생성에 실패했습니다.'
    });
  }
});

// PATCH /api/orders/:orderId/status - 주문 상태 변경
router.patch('/:orderId/status', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    // 유효한 상태인지 확인
    const validStatuses = ['received', 'in_progress', 'completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: '유효하지 않은 상태입니다.'
      });
    }

    // 주문 존재 확인
    const orderResult = await query(
      'SELECT id, status FROM orders WHERE id = $1',
      [orderId]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: '주문을 찾을 수 없습니다.'
      });
    }

    const currentStatus = orderResult.rows[0].status;

    // 상태 전환 유효성 검증
    const validTransitions = {
      'received': ['in_progress'],
      'in_progress': ['completed'],
      'completed': []
    };

    if (!validTransitions[currentStatus]?.includes(status)) {
      return res.status(400).json({
        success: false,
        error: '유효하지 않은 상태 변경입니다.'
      });
    }

    // 상태 업데이트
    const updateResult = await query(`
      UPDATE orders
      SET status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING id, status, updated_at
    `, [status, orderId]);

    res.json({
      success: true,
      data: {
        id: updateResult.rows[0].id,
        status: updateResult.rows[0].status,
        updatedAt: updateResult.rows[0].updated_at
      }
    });
  } catch (error) {
    console.error('주문 상태 변경 오류:', error);
    res.status(500).json({
      success: false,
      error: '주문 상태 변경에 실패했습니다.'
    });
  }
});

export default router;

