import { useState, useMemo } from 'react'
import './App.css'

function App() {
  // 화면 전환 상태
  const [currentView, setCurrentView] = useState('order') // 'order' or 'admin'

  // 임의의 커피 메뉴 데이터
  const [menus] = useState([
    {
      id: 1,
      name: '아메리카노(ICE)',
      price: 4000,
      description: '간단한 설명...',
      imageUrl: '/americano-ice.jpg',
      options: [
        { id: 1, name: '샷 추가', price: 500 },
        { id: 2, name: '시럽 추가', price: 0 }
      ]
    },
    {
      id: 2,
      name: '아메리카노(HOT)',
      price: 4000,
      description: '간단한 설명...',
      imageUrl: '/americano-hot.jpg',
      options: [
        { id: 1, name: '샷 추가', price: 500 },
        { id: 2, name: '시럽 추가', price: 0 }
      ]
    },
    {
      id: 3,
      name: '카페라떼',
      price: 5000,
      description: '간단한 설명...',
      imageUrl: '/caffe-latte.jpg',
      options: [
        { id: 1, name: '샷 추가', price: 500 },
        { id: 2, name: '시럽 추가', price: 0 }
      ]
    },
    {
      id: 4,
      name: '카푸치노',
      price: 5500,
      description: '간단한 설명...',
      imageUrl: '/cappuccino.jpg',
      options: [
        { id: 1, name: '샷 추가', price: 500 },
        { id: 2, name: '시럽 추가', price: 0 }
      ]
    },
    {
      id: 5,
      name: '바닐라라떼',
      price: 6000,
      description: '간단한 설명...',
      imageUrl: '/latte.jpg',
      options: [
        { id: 1, name: '샷 추가', price: 500 },
        { id: 2, name: '시럽 추가', price: 0 }
      ]
    },
    {
      id: 6,
      name: '카라멜마키아토',
      price: 6500,
      description: '간단한 설명...',
      imageUrl: '/latte.jpg',
      options: [
        { id: 1, name: '샷 추가', price: 500 },
        { id: 2, name: '시럽 추가', price: 0 }
      ]
    }
  ])

  // 주문하기 화면 상태
  const [cart, setCart] = useState([])
  const [selectedOptions, setSelectedOptions] = useState({})

  // 관리자 화면 상태
  const [orders, setOrders] = useState([]) // 주문 목록
  const [stock, setStock] = useState([
    { menuId: 1, menuName: '아메리카노(ICE)', stock: 10 },
    { menuId: 2, menuName: '아메리카노(HOT)', stock: 10 },
    { menuId: 3, menuName: '카페라떼', stock: 10 }
  ])

  // 주문 ID 카운터
  const [orderIdCounter, setOrderIdCounter] = useState(1)

  // 옵션 선택/해제
  const toggleOption = (menuId, optionId) => {
    setSelectedOptions(prev => {
      const menuOptions = prev[menuId] || []
      if (menuOptions.includes(optionId)) {
        return {
          ...prev,
          [menuId]: menuOptions.filter(id => id !== optionId)
        }
      } else {
        return {
          ...prev,
          [menuId]: [...menuOptions, optionId]
        }
      }
    })
  }

  // 장바구니에 추가
  const addToCart = (menu) => {
    const selectedOptionIds = selectedOptions[menu.id] || []
    const selectedOptionDetails = menu.options.filter(opt => selectedOptionIds.includes(opt.id))
    
    const optionPrice = selectedOptionDetails.reduce((sum, opt) => sum + opt.price, 0)
    const totalPrice = (menu.price + optionPrice)
    
    const optionNames = selectedOptionDetails.map(opt => opt.name).join(', ')
    const cartItemKey = `${menu.id}-${selectedOptionIds.sort().join(',')}`
    
    // 동일한 메뉴+옵션 조합이 있는지 확인
    const existingItemIndex = cart.findIndex(item => item.key === cartItemKey)
    
    if (existingItemIndex >= 0) {
      // 수량 증가
      const newCart = [...cart]
      newCart[existingItemIndex].quantity += 1
      newCart[existingItemIndex].totalPrice = newCart[existingItemIndex].itemPrice * newCart[existingItemIndex].quantity
      setCart(newCart)
    } else {
      // 새 아이템 추가
      const newItem = {
        key: cartItemKey,
        menuId: menu.id,
        menuName: menu.name,
        basePrice: menu.price,
        selectedOptions: selectedOptionDetails,
        optionNames: optionNames,
        quantity: 1,
        itemPrice: totalPrice,
        totalPrice: totalPrice
      }
      setCart([...cart, newItem])
    }
  }

  // 총 금액 계산
  const totalAmount = cart.reduce((sum, item) => sum + item.totalPrice, 0)

  // 주문하기
  const handleOrder = () => {
    if (cart.length === 0) {
      alert('장바구니가 비어있습니다.')
      return
    }
    
    // 주문 생성
    const newOrder = {
      id: orderIdCounter,
      orderTime: new Date(),
      items: cart.map(item => ({
        menuId: item.menuId,
        menuName: item.menuName,
        quantity: item.quantity,
        price: item.itemPrice,
        optionNames: item.optionNames
      })),
      totalAmount: totalAmount,
      status: 'received' // 주문 접수 상태로 시작
    }

    setOrders([...orders, newOrder])
    setOrderIdCounter(orderIdCounter + 1)
    
    alert('주문이 완료되었습니다!')
    setCart([])
    setSelectedOptions({})
  }

  // 장바구니 아이템 제거
  const removeFromCart = (itemKey) => {
    setCart(cart.filter(item => item.key !== itemKey))
  }

  // 재고 조정
  const adjustStock = (menuId, change) => {
    setStock(prevStock => 
      prevStock.map(item => {
        if (item.menuId === menuId) {
          const newStock = item.stock + change
          return { ...item, stock: newStock >= 0 ? newStock : 0 }
        }
        return item
      })
    )
  }

  // 주문 상태 변경
  const changeOrderStatus = (orderId, newStatus) => {
    setOrders(prevOrders =>
      prevOrders.map(order =>
        order.id === orderId ? { ...order, status: newStatus } : order
      )
    )
  }

  // 대시보드 통계 계산 (메모이제이션)
  const dashboardStats = useMemo(() => ({
    totalOrders: orders.length,
    receivedOrders: orders.filter(o => o.status === 'received').length,
    inProgressOrders: orders.filter(o => o.status === 'in_progress').length,
    completedOrders: orders.filter(o => o.status === 'completed').length
  }), [orders])

  // 재고 상태 상수
  const STOCK_STATUS = {
    OUT_OF_STOCK: { text: '품절', color: '#ef4444', threshold: 0 },
    WARNING: { text: '주의', color: '#f59e0b', threshold: 5 },
    NORMAL: { text: '정상', color: '#10b981', threshold: Infinity }
  }

  // 재고 상태 판단
  const getStockStatus = (stockCount) => {
    if (stockCount === STOCK_STATUS.OUT_OF_STOCK.threshold) return STOCK_STATUS.OUT_OF_STOCK
    if (stockCount < STOCK_STATUS.WARNING.threshold) return STOCK_STATUS.WARNING
    return STOCK_STATUS.NORMAL
  }

  // 날짜 포맷팅
  const formatDate = (date) => {
    const d = new Date(date)
    const month = d.getMonth() + 1
    const day = d.getDate()
    const hours = d.getHours()
    const minutes = d.getMinutes().toString().padStart(2, '0')
    return `${month}월 ${day}일 ${hours}:${minutes}`
  }

  return (
    <div className="app">
      {/* 헤더 */}
      <header className="header">
        <div className="logo">COZY</div>
        <nav className="nav">
          <button 
            className={`nav-button ${currentView === 'order' ? 'active' : ''}`}
            onClick={() => setCurrentView('order')}
          >
            주문하기
          </button>
          <button 
            className={`nav-button ${currentView === 'admin' ? 'active' : ''}`}
            onClick={() => setCurrentView('admin')}
          >
            관리자
          </button>
        </nav>
      </header>

      {/* 주문하기 화면 */}
      {currentView === 'order' && (
        <>
          {/* 메뉴 영역 */}
          <main className="main-content">
            <div className="menu-grid">
              {menus.map(menu => (
                <div key={menu.id} className="menu-card">
                  {/* 이미지 */}
                  <div className="menu-image">
                    {menu.imageUrl ? (
                      <img 
                        src={menu.imageUrl} 
                        alt={menu.name}
                        onError={(e) => {
                          const placeholder = e.target.nextElementSibling;
                          if (placeholder) {
                            e.target.style.display = 'none';
                            placeholder.style.display = 'flex';
                          }
                        }}
                      />
                    ) : null}
                    <div 
                      className="image-placeholder" 
                      style={{ display: menu.imageUrl ? 'none' : 'flex' }}
                    >
                      <span>이미지</span>
                    </div>
                  </div>

                  {/* 메뉴 정보 */}
                  <div className="menu-info">
                    <h3 className="menu-name">{menu.name}</h3>
                    <p className="menu-price">{menu.price.toLocaleString()}원</p>
                    <p className="menu-description">{menu.description}</p>
                  </div>

                  {/* 커스터마이징 옵션 */}
                  <div className="menu-options">
                    {menu.options.map(option => (
                      <label key={option.id} className="option-label">
                        <input
                          type="checkbox"
                          checked={(selectedOptions[menu.id] || []).includes(option.id)}
                          onChange={() => toggleOption(menu.id, option.id)}
                        />
                        <span>
                          {option.name} ({option.price > 0 ? `+${option.price.toLocaleString()}원` : '+0원'})
                        </span>
                      </label>
                    ))}
                  </div>

                  {/* 담기 버튼 */}
                  <button className="add-to-cart-button" onClick={() => addToCart(menu)}>
                    담기
                  </button>
                </div>
              ))}
            </div>
          </main>

          {/* 장바구니 영역 */}
          <div className="cart-section">
            <h2 className="cart-title">장바구니</h2>
            <div className="cart-content">
              <div className="cart-items">
                {cart.length === 0 ? (
                  <p className="empty-cart">장바구니가 비어있습니다.</p>
                ) : (
                  cart.map(item => (
                    <div key={item.key} className="cart-item">
                      <span className="cart-item-name">
                        {item.menuName} {item.optionNames ? `(${item.optionNames})` : ''} X {item.quantity}
                      </span>
                      <span className="cart-item-price">{item.totalPrice.toLocaleString()}원</span>
                      <button className="remove-item-button" onClick={() => removeFromCart(item.key)}>×</button>
                    </div>
                  ))
                )}
              </div>
              <div className="cart-summary">
                <div className="total-amount">
                  <span className="total-label">총 금액</span>
                  <span className="total-value">{totalAmount.toLocaleString()}원</span>
                </div>
                <button 
                  className="order-button" 
                  onClick={handleOrder}
                  disabled={cart.length === 0}
                >
                  주문하기
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* 관리자 화면 */}
      {currentView === 'admin' && (
        <main className="admin-content">
          {/* 관리자 대시보드 */}
          <section className="admin-section">
            <h2 className="section-title">관리자 대시보드</h2>
            <div className="dashboard-stats">
              <div className="stat-item">
                <span className="stat-label">총 주문</span>
                <span className="stat-value">{dashboardStats.totalOrders}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">주문 접수</span>
                <span className="stat-value">{dashboardStats.receivedOrders}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">제조 중</span>
                <span className="stat-value">{dashboardStats.inProgressOrders}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">제조 완료</span>
                <span className="stat-value">{dashboardStats.completedOrders}</span>
              </div>
            </div>
          </section>

          {/* 재고 현황 */}
          <section className="admin-section">
            <h2 className="section-title">재고 현황</h2>
            <div className="stock-grid">
              {stock.map(item => {
                const status = getStockStatus(item.stock)
                return (
                  <div key={item.menuId} className="stock-card">
                    <div className="stock-info">
                      <h3 className="stock-menu-name">{item.menuName}</h3>
                      <div className="stock-details">
                        <span className="stock-count">{item.stock}개</span>
                        <span className="stock-status" style={{ color: status.color }}>
                          {status.text}
                        </span>
                      </div>
                    </div>
                    <div className="stock-controls">
                      <button 
                        className="stock-button stock-decrease"
                        onClick={() => adjustStock(item.menuId, -1)}
                        disabled={item.stock === 0}
                      >
                        -
                      </button>
                      <button 
                        className="stock-button stock-increase"
                        onClick={() => adjustStock(item.menuId, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* 주문 현황 */}
          <section className="admin-section">
            <h2 className="section-title">주문 현황</h2>
            <div className="orders-list">
              {orders.length === 0 ? (
                <p className="empty-orders">주문이 없습니다.</p>
              ) : (
                [...orders].sort((a, b) => new Date(b.orderTime) - new Date(a.orderTime)).map(order => (
                  <div key={order.id} className="order-item">
                    <div className="order-info">
                      <div className="order-time">{formatDate(order.orderTime)}</div>
                      <div className="order-items">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="order-item-detail">
                            {item.menuName} {item.optionNames ? `(${item.optionNames})` : ''} x {item.quantity}
                          </div>
                        ))}
                      </div>
                      <div className="order-amount">{order.totalAmount.toLocaleString()}원</div>
                    </div>
                    <div className="order-actions">
                      {order.status === 'received' && (
                        <button 
                          className="status-button status-in-progress"
                          onClick={() => changeOrderStatus(order.id, 'in_progress')}
                        >
                          제조 시작
                        </button>
                      )}
                      {order.status === 'in_progress' && (
                        <button 
                          className="status-button status-completed"
                          onClick={() => changeOrderStatus(order.id, 'completed')}
                        >
                          제조 완료
                        </button>
                      )}
                      {order.status === 'completed' && (
                        <span className="status-completed-text">완료</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </main>
      )}
    </div>
  )
}

export default App
