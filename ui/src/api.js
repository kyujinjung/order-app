// API 기본 URL
// 환경 변수에서 가져오거나 기본값 사용 (개발 환경)
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

// API 호출 헬퍼 함수
async function apiCall(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });

    // 응답이 JSON인지 확인
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text();
      throw new Error(`서버 응답 오류: ${response.status} ${response.statusText}\n${text}`);
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `API 호출에 실패했습니다. (${response.status})`);
    }

    return data;
  } catch (error) {
    console.error('API 호출 오류:', error);
    
    // 네트워크 오류 처리
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('서버에 연결할 수 없습니다. 서버가 실행 중인지 확인해주세요.');
    }
    
    throw error;
  }
}

// 메뉴 관련 API
export const menuAPI = {
  // 메뉴 목록 조회
  getMenus: async () => {
    const response = await apiCall('/menus');
    return response.data;
  },

  // 재고 조회
  getStock: async () => {
    const response = await apiCall('/menus/stock');
    return response.data;
  },

  // 재고 조정
  updateStock: async (menuId, change) => {
    const response = await apiCall(`/menus/${menuId}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({ change })
    });
    return response.data;
  }
};

// 주문 관련 API
export const orderAPI = {
  // 주문 생성
  createOrder: async (items, totalAmount) => {
    const response = await apiCall('/orders', {
      method: 'POST',
      body: JSON.stringify({ items, totalAmount })
    });
    return response.data;
  },

  // 주문 목록 조회
  getOrders: async (status = null) => {
    const query = status ? `?status=${status}` : '';
    const response = await apiCall(`/orders${query}`);
    return response.data;
  },

  // 주문 상세 조회
  getOrder: async (orderId) => {
    const response = await apiCall(`/orders/${orderId}`);
    return response.data;
  },

  // 주문 상태 변경
  updateOrderStatus: async (orderId, status) => {
    const response = await apiCall(`/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    return response.data;
  },

  // 주문 통계 조회
  getStatistics: async () => {
    const response = await apiCall('/orders/statistics');
    return response.data;
  }
};

