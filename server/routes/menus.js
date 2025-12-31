import express from 'express';
import { query } from '../db.js';

const router = express.Router();

// GET /api/menus - 메뉴 목록 조회
router.get('/', async (req, res) => {
  try {
    // 메뉴와 옵션을 함께 조회
    const menusResult = await query(`
      SELECT 
        m.id,
        m.name,
        m.description,
        m.price,
        m.image,
        m.stock,
        m.created_at,
        m.updated_at
      FROM menus m
      ORDER BY m.id
    `);

    const menus = menusResult.rows;

    // 각 메뉴의 옵션 조회
    for (const menu of menus) {
      const optionsResult = await query(`
        SELECT id, name, price
        FROM options
        WHERE menu_id = $1
        ORDER BY id
      `, [menu.id]);

      menu.options = optionsResult.rows;
      // 재고는 관리자 화면에서만 사용하므로 일반 조회에서는 제외
      delete menu.stock;
    }

    res.json({
      success: true,
      data: menus
    });
  } catch (error) {
    console.error('메뉴 조회 오류:', error);
    res.status(500).json({
      success: false,
      error: '메뉴 조회에 실패했습니다.'
    });
  }
});

// GET /api/menus/stock - 재고 조회 (관리자용)
router.get('/stock', async (req, res) => {
  try {
    const result = await query(`
      SELECT 
        id as "menuId",
        name as "menuName",
        stock
      FROM menus
      ORDER BY id
    `);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('재고 조회 오류:', error);
    res.status(500).json({
      success: false,
      error: '재고 조회에 실패했습니다.'
    });
  }
});

// PATCH /api/menus/:menuId/stock - 재고 조정
router.patch('/:menuId/stock', async (req, res) => {
  try {
    const { menuId } = req.params;
    const { change } = req.body;

    if (!change || (change !== 1 && change !== -1)) {
      return res.status(400).json({
        success: false,
        error: 'change 값은 +1 또는 -1이어야 합니다.'
      });
    }

    // 현재 재고 조회
    const currentStockResult = await query(
      'SELECT stock, name FROM menus WHERE id = $1',
      [menuId]
    );

    if (currentStockResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: '메뉴를 찾을 수 없습니다.'
      });
    }

    const currentStock = currentStockResult.rows[0].stock;
    const newStock = currentStock + change;

    if (newStock < 0) {
      return res.status(400).json({
        success: false,
        error: '재고는 0 이하로 내려갈 수 없습니다.'
      });
    }

    // 재고 업데이트
    await query(
      'UPDATE menus SET stock = $1 WHERE id = $2',
      [newStock, menuId]
    );

    res.json({
      success: true,
      data: {
        menuId: parseInt(menuId),
        menuName: currentStockResult.rows[0].name,
        stock: newStock
      }
    });
  } catch (error) {
    console.error('재고 조정 오류:', error);
    res.status(500).json({
      success: false,
      error: '재고 조정에 실패했습니다.'
    });
  }
});

export default router;

