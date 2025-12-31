import { useState, useMemo, useEffect } from 'react'
import './App.css'
import { menuAPI, orderAPI } from './api'

function App() {
  // 화면 전환 상태
  const [currentView, setCurrentView] = useState('order') // 'order' or 'admin'

  // 메뉴 데이터 (API에서 로드)
  const [menus, setMenus] = useState([])
  const [menusLoading, setMenusLoading] = useState(true)

  // 주문하기 화면 상태
  const [cart, setCart] = useState([])
  const [selectedOptions, setSelectedOptions] = useState({})

  // 관리자 화면 상태
  const [orders, setOrders] = useState([]) // 주문 목록
  const [stock, setStock] = useState([]) // 재고 목록
  const [dashboardStats, setDashboardStats] = useState({
    totalOrders: 0,
    receivedOrders: 0,
    inProgressOrders: 0,
    completedOrders: 0
  })
  const [adminLoading, setAdminLoading] = useState(false)

  // 메뉴 데이터 로드
  useEffect(() => {
    const loadMenus = async () => {
      try {
        setMenusLoading(true)
        const data = await menuAPI.getMenus()
        // image 필드를 imageUrl로 변환
        const menusWithImageUrl = data.map(menu => ({
          ...menu,
          imageUrl: menu.image || null
        }))
        setMenus(menusWithImageUrl)
      } catch (error) {
        console.error('메뉴 로드 실패:', error)
        const errorMessage = error.message || '메뉴를 불러오는데 실패했습니다.'
        alert(`메뉴 로드 실패: ${errorMessage}\n\n서버가 실행 중인지 확인해주세요. (http://localhost:3001)`)
      } finally {
        setMenusLoading(false)
      }
    }
    loadMenus()
  }, [])

  // 관리자 화면 데이터 로드
  useEffect(() => {
    if (currentView === 'admin') {
      const loadAdminData = async () => {
        try {
          setAdminLoading(true)
          
          // 각 API를 개별적으로 호출하여 부분 실패 시에도 나머지 데이터는 표시
          const results = await Promise.allSettled([
            orderAPI.getOrders(),
            menuAPI.getStock(),
            orderAPI.getStatistics()
          ])
          
          // 주문 목록
          if (results[0].status === 'fulfilled') {
            setOrders(results[0].value)
          } else {
            console.error('주문 목록 로드 실패:', results[0].reason)
            setOrders([])
          }
          
          // 재고 정보
          if (results[1].status === 'fulfilled') {
            setStock(results[1].value)
          } else {
            console.error('재고 정보 로드 실패:', results[1].reason)
            setStock([])
          }
          
          // 통계 정보
          if (results[2].status === 'fulfilled') {
            setDashboardStats(results[2].value)
          } else {
            console.error('통계 정보 로드 실패:', results[2].reason)
            setDashboardStats({
              totalOrders: 0,
              receivedOrders: 0,
              inProgressOrders: 0,
              completedOrders: 0
            })
          }
          
          // 모든 요청이 실패한 경우에만 에러 표시
          const allFailed = results.every(r => r.status === 'rejected')
          if (allFailed) {
            const errorMessages = results
              .filter(r => r.status === 'rejected')
              .map(r => r.reason?.message || '알 수 없는 오류')
              .join('\n')
            alert(`관리자 데이터를 불러오는데 실패했습니다.\n\n${errorMessages}\n\n서버가 실행 중인지 확인해주세요. (http://localhost:3001)`)
          } else {
            // 일부만 실패한 경우 콘솔에만 표시
            const failedCount = results.filter(r => r.status === 'rejected').length
            if (failedCount > 0) {
              console.warn(`${failedCount}개의 데이터를 불러오는데 실패했습니다.`)
            }
          }
        } catch (error) {
          console.error('관리자 데이터 로드 실패:', error)
          const errorMessage = error.message || '관리자 데이터를 불러오는데 실패했습니다.'
          alert(`관리자 데이터 로드 실패: ${errorMessage}\n\n서버가 실행 중인지 확인해주세요. (http://localhost:3001)`)
        } finally {
          setAdminLoading(false)
        }
      }
      loadAdminData()
    }
  }, [currentView])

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
  const handleOrder = async () => {
    if (cart.length === 0) {
      alert('장바구니가 비어있습니다.')
      return
    }
    
    try {
      // API 요청 형식으로 변환
      const orderItems = cart.map(item => ({
        menuId: item.menuId,
        quantity: item.quantity,
        selectedOptions: item.selectedOptions.map(opt => opt.id)
      }))

      await orderAPI.createOrder(orderItems, totalAmount)
      
      alert('주문이 완료되었습니다!')
      setCart([])
      setSelectedOptions({})
      
      // 관리자 화면이면 주문 목록 새로고침
      if (currentView === 'admin') {
        const [ordersData, statsData] = await Promise.all([
          orderAPI.getOrders(),
          orderAPI.getStatistics()
        ])
        setOrders(ordersData)
        setDashboardStats(statsData)
      }
    } catch (error) {
      console.error('주문 실패:', error)
      alert(error.message || '주문에 실패했습니다.')
    }
  }

  // 장바구니 아이템 제거
  const removeFromCart = (itemKey) => {
    setCart(cart.filter(item => item.key !== itemKey))
  }

  // 재고 조정
  const adjustStock = async (menuId, change) => {
    try {
      const updatedStock = await menuAPI.updateStock(menuId, change)
      setStock(prevStock => 
        prevStock.map(item => 
          item.menuId === menuId ? updatedStock : item
        )
      )
    } catch (error) {
      console.error('재고 조정 실패:', error)
      alert(error.message || '재고 조정에 실패했습니다.')
    }
  }

  // 주문 상태 변경
  const changeOrderStatus = async (orderId, newStatus) => {
    try {
      // 현재 주문의 이전 상태 저장
      const currentOrder = orders.find(order => order.id === orderId)
      const previousStatus = currentOrder?.status
      
      // 주문 상태 변경
      await orderAPI.updateOrderStatus(orderId, newStatus)
      
      // 주문 목록 및 통계 새로고침 (부분 실패 허용)
      const results = await Promise.allSettled([
        orderAPI.getOrders(),
        orderAPI.getStatistics()
      ])
      
      // 주문 목록 업데이트 및 통계 계산
      let updatedOrdersList = null
      
      if (results[0].status === 'fulfilled') {
        updatedOrdersList = results[0].value
        setOrders(updatedOrdersList)
      } else {
        console.error('주문 목록 새로고침 실패:', results[0].reason)
        // 상태 변경은 성공했으므로 로컬 상태만 업데이트
        setOrders(prevOrders => {
          updatedOrdersList = prevOrders.map(order =>
            order.id === orderId ? { ...order, status: newStatus } : order
          )
          return updatedOrdersList
        })
      }
      
      // 통계 업데이트
      if (results[1].status === 'fulfilled') {
        setDashboardStats(results[1].value)
      } else {
        console.error('통계 새로고침 실패:', results[1].reason)
        // 로컬 통계 업데이트 (업데이트된 주문 목록을 기반으로 재계산)
        if (updatedOrdersList) {
          const newStats = {
            totalOrders: updatedOrdersList.length,
            receivedOrders: updatedOrdersList.filter(o => o.status === 'received').length,
            inProgressOrders: updatedOrdersList.filter(o => o.status === 'in_progress').length,
            completedOrders: updatedOrdersList.filter(o => o.status === 'completed').length
          }
          setDashboardStats(newStats)
        }
      }
    } catch (error) {
      console.error('주문 상태 변경 실패:', error)
      const errorMessage = error.message || '주문 상태 변경에 실패했습니다.'
      alert(`주문 상태 변경 실패: ${errorMessage}\n\n서버가 실행 중인지 확인해주세요.`)
    }
  }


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
            {menusLoading ? (
              <div style={{ textAlign: 'center', padding: '2rem' }}>메뉴를 불러오는 중...</div>
            ) : (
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
            )}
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
          {adminLoading ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>오는 중...</div>
          ) : (
            <>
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
                            {item.menuName} x {item.quantity}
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
            </>
          )}
        </main>
      )}
    </div>
  )
}

export default App
