-- 초기 데이터 삽입

-- 메뉴 데이터
INSERT INTO menus (name, description, price, image, stock) VALUES
('아메리카노(ICE)', '시원한 아메리카노', 4000, '/americano-ice.jpg', 10),
('아메리카노(HOT)', '따뜻한 아메리카노', 4000, '/americano-hot.jpg', 10),
('카페라떼', '부드러운 카페라떼', 5000, '/caffe-latte.jpg', 10),
('카푸치노', '진한 카푸치노', 5500, NULL, 10),
('바닐라라떼', '달콤한 바닐라라떼', 6000, NULL, 10),
('카라멜마키아토', '달콤한 카라멜마키아토', 6500, NULL, 10)
ON CONFLICT DO NOTHING;

-- 옵션 데이터
-- 아메리카노(ICE) 옵션
INSERT INTO options (name, price, menu_id) VALUES
('샷 추가', 500, 1),
('시럽 추가', 0, 1);

-- 아메리카노(HOT) 옵션
INSERT INTO options (name, price, menu_id) VALUES
('샷 추가', 500, 2),
('시럽 추가', 0, 2);

-- 카페라떼 옵션
INSERT INTO options (name, price, menu_id) VALUES
('샷 추가', 500, 3),
('시럽 추가', 0, 3);

-- 카푸치노 옵션
INSERT INTO options (name, price, menu_id) VALUES
('샷 추가', 500, 4),
('시럽 추가', 0, 4);

-- 바닐라라떼 옵션
INSERT INTO options (name, price, menu_id) VALUES
('샷 추가', 500, 5),
('시럽 추가', 0, 5);

-- 카라멜마키아토 옵션
INSERT INTO options (name, price, menu_id) VALUES
('샷 추가', 500, 6),
('시럽 추가', 0, 6);

