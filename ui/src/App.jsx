import { useState } from 'react'
import './App.css'

function App() {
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

  const [cart, setCart] = useState([])
  const [selectedOptions, setSelectedOptions] = useState({}) // { menuId: [optionId1, optionId2, ...] }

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
    
    // TODO: 서버로 주문 전송
    alert('주문이 완료되었습니다!')
    setCart([])
    setSelectedOptions({})
  }

  // 장바구니 아이템 제거
  const removeFromCart = (itemKey) => {
    setCart(cart.filter(item => item.key !== itemKey))
  }

  return (
    <div className="app">
      {/* 헤더 */}
      <header className="header">
        <div className="logo">COZY</div>
        <nav className="nav">
          <button className="nav-button active">주문하기</button>
          <button className="nav-button">관리자</button>
        </nav>
      </header>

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
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'flex';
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
    </div>
  )
}

export default App

