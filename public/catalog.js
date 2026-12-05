/* Danh mục cửa hàng + nhiệm vụ. Dùng chung cho server (require) và trình duyệt (window.CATALOG). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CATALOG = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const THEMES = [
    { id: 'cozy', name: 'Phòng khách ấm cúng', desc: 'Tường xanh nhạt, sàn gỗ ấm' },
    { id: 'pastel', name: 'Phòng ngủ pastel', desc: 'Màu hồng kem, nhẹ nhàng' },
    { id: 'forest', name: 'Nhà gỗ trong rừng', desc: 'Gỗ nâu, xanh lá, thơm mùi thông' },
    { id: 'ocean', name: 'Phòng biển xanh', desc: 'Sóng xanh, cát vàng' },
    { id: 'space', name: 'Phòng sao đêm', desc: 'Tím chàm, đầy sao' },
    { id: 'garden', name: 'Sân vườn nhỏ', desc: 'Cỏ xanh, hàng rào trắng' },
  ];
  // 10 chủ đề quốc gia mới: mỗi chủ đề 3 lựa chọn (id = nhóm + 1..3). Sau này sẽ bán trong shop (price).
  const THEME_GROUPS = [
    { id: 'jp', name: 'Nhật Bản', desc: 'Tatami · cửa shoji · hoa anh đào', opts: ['Sakura', 'Fuji', 'Trúc xanh'] },
    { id: 'kr', name: 'Hàn Quốc', desc: 'Hanok · chấn song gỗ · trăng', opts: ['Hanok gỗ', 'Trăng thanh', 'Thu phong'] },
    { id: 'nd', name: 'Bắc Âu', desc: 'Hygge · gỗ sáng · hình học', opts: ['Hygge sáng', 'Aurora', 'Cabin đỏ'] },
    { id: 'gr', name: 'Hy Lạp', desc: 'Vôi trắng · vòm cung · biển xanh', opts: ['Santorini', 'Biển Aegean', 'Ô-liu'] },
    { id: 'ma', name: 'Ma-rốc', desc: 'Gạch zellige · vòm · đèn đồng', opts: ['Zellige xanh', 'Hoàng thổ', 'Đêm sa mạc'] },
    { id: 'in', name: 'Ấn Độ', desc: 'Mandala · cung điện · hoa vạn thọ', opts: ['Rajasthan', 'Hoa sen', 'Vạn thọ'] },
    { id: 'mx', name: 'Mexico', desc: 'Papel picado · talavera · xương rồng', opts: ['Fiesta', 'Xương rồng', 'Hoàng hôn'] },
    { id: 'fr', name: 'Pháp', desc: 'Phào chỉ · sàn xương cá · Paris', opts: ['Paris kem', 'Xanh pastel', 'Lavender'] },
    { id: 'cn', name: 'Trung Hoa', desc: 'Sóng vàng · lồng đèn · xanh trắng', opts: ['Đỏ vàng', 'Xanh trắng', 'Ngọc bích'] },
    { id: 'vn', name: 'Việt Nam xưa', desc: 'Phố cổ · gạch bông · cửa chớp xanh', opts: ['Phố cổ', 'Đồng lúa', 'Hạ Long'] },
  ];
  THEME_GROUPS.forEach(g => { g.price = 0; g.ids = g.opts.map((_, i) => g.id + (i + 1)); g.ids.forEach((id, i) => THEMES.push({ id, name: g.name + ' · ' + g.opts[i], desc: g.desc, group: g.id, hidden: true })); });
  const WALL_COLORS = ['#cdeaf0', '#f7d6e0', '#d9efc9', '#ffe7b0', '#e2d6f5', '#ffffff', '#3b4a8a', '#5b4a9a'];
  const FLOORS = [['wood', 'Sàn gỗ'], ['tile', 'Gạch ca-rô'], ['carpet', 'Thảm len'], ['grass', 'Cỏ xanh'], ['tatami', 'Chiếu tatami'], ['marble', 'Đá cẩm thạch'], ['mosaic', 'Gạch hoa'], ['herring', 'Sàn xương cá'], ['checker', 'Gạch ca-rô lớn']];

  const DECOR_SLOTS = [['wallL', 'Tường trái'], ['wallR', 'Tường phải'], ['ceil', 'Trần nhà'], ['floorL', 'Góc trái'], ['floorR', 'Góc phải'], ['rug', 'Thảm']];
  const WEAR_SLOTS = [['head', 'Mũ'], ['face', 'Kính'], ['neck', 'Cổ'], ['body', 'Áo'], ['back', 'Lưng']];

  const items = [];
  const PRICE_MULT = 2; // giá cửa hàng nhân đôi (riêng chủ đề quốc gia giữ nguyên)
  const add = (cat, slot, id, name, price, extra) => items.push(Object.assign({ id, cat, slot, name, price: (slot === 'theme' || cat === 'kbd') ? price : price * PRICE_MULT, free: price === 0 && !(extra && extra.drop) }, extra || {}));
  // trang trí nhà
  [['frame_flower', 'wallL', 'Tranh hoa', 0], ['mirror', 'wallR', 'Gương tròn', 0], ['lantern', 'ceil', 'Đèn lồng giấy', 0], ['basket', 'floorL', 'Giỏ mây', 0], ['cushion', 'floorR', 'Gối tựa', 0], ['rug_stripe', 'rug', 'Thảm sọc', 0],
    ['frame_sun', 'wallL', 'Tranh hoàng hôn', 0], ['frame_cat', 'wallL', 'Tranh mèo', 60], ['clock', 'wallL', 'Đồng hồ treo tường', 80], ['pennants', 'wallL', 'Cờ đuôi nheo', 70],
    ['shelf_plant', 'wallR', 'Kệ cây nhỏ', 0], ['frame_dog', 'wallR', 'Tranh chó', 60], ['calendar', 'wallR', 'Lịch treo tường', 50], ['neon_heart', 'wallR', 'Đèn neon trái tim', 150],
    ['lamp_pendant', 'ceil', 'Đèn thả', 0], ['bunting', 'ceil', 'Dây cờ hội', 80], ['star_mobile', 'ceil', 'Chuông gió ngôi sao', 120],
    ['plant_pot', 'floorL', 'Chậu cây', 0], ['cat_tree', 'floorL', 'Cây leo cho mèo', 220], ['bookcase', 'floorL', 'Tủ sách', 180], ['toybox', 'floorL', 'Hộp đồ chơi', 100],
    ['lamp_floor', 'floorR', 'Đèn cây', 0], ['fishtank', 'floorR', 'Bể cá', 240], ['armchair', 'floorR', 'Ghế bành', 200], ['scratcher', 'floorR', 'Trụ cào móng', 120],
    ['rug_round', 'rug', 'Thảm tròn cam', 0], ['rug_star', 'rug', 'Thảm ngôi sao', 100], ['rug_paw', 'rug', 'Thảm dấu chân', 120], ['rug_green', 'rug', 'Thảm cỏ xanh', 90],
    ['frame_moon', 'wallL', 'Tranh trăng sao', 90], ['frame_paw', 'wallL', 'Tranh dấu chân', 70], ['wreath', 'wallL', 'Vòng hoa treo tường', 110], ['surfboard', 'wallL', 'Ván lướt sóng', 130], ['shelf_books', 'wallL', 'Kệ sách mini', 100],
    ['mirror_heart', 'wallR', 'Gương trái tim', 90], ['frame_rainbow', 'wallR', 'Tranh cầu vồng', 80], ['shelf_cups', 'wallR', 'Kệ cốc', 100], ['poster_dino', 'wallR', 'Áp phích khủng long', 70], ['sock_xmas', 'wallR', 'Tất Giáng sinh', 60],
    ['chandelier', 'ceil', 'Đèn chùm', 200], ['cloud_lamp', 'ceil', 'Đèn đám mây', 140], ['paper_stars', 'ceil', 'Sao giấy rủ', 90], ['balloons_ceil', 'ceil', 'Chùm bóng bay', 110],
    ['dog_house', 'floorL', 'Nhà cho chó', 240], ['cactus', 'floorL', 'Chậu xương rồng', 90], ['globe', 'floorL', 'Quả địa cầu', 130], ['tent', 'floorL', 'Lều ngủ', 190], ['chest', 'floorL', 'Rương kho báu', 260],
    ['beanbag', 'floorR', 'Ghế lười', 160], ['xmas_tree', 'floorR', 'Cây thông', 220], ['vase_flower', 'floorR', 'Bình hoa lớn', 110], ['trophy', 'floorR', 'Cúp vô địch', 180], ['rocking_horse', 'floorR', 'Ngựa bập bênh', 230],
    ['rug_rainbow', 'rug', 'Thảm cầu vồng', 140], ['rug_heart', 'rug', 'Thảm trái tim', 110], ['rug_fish', 'rug', 'Thảm cá', 120], ['rug_checker', 'rug', 'Thảm ca-rô', 100], ['rug_sun', 'rug', 'Thảm mặt trời', 130],
  ].forEach(([id, slot, name, price]) => add('decor', slot, id, name, price));
  // quần áo & phụ kiện cho bé
  [['crown', 'head', 'Vương miện', 150], ['flower', 'head', 'Hoa cài tai', 60], ['hat_noel', 'head', 'Mũ Noel', 80], ['cap', 'head', 'Mũ lưỡi trai', 70], ['propeller', 'head', 'Mũ chong chóng', 90], ['sleepcap', 'head', 'Mũ ngủ', 80], ['party', 'head', 'Mũ sinh nhật', 60], ['chef', 'head', 'Mũ đầu bếp', 100],
    ['glasses', 'face', 'Kính tròn', 70], ['sunglasses', 'face', 'Kính râm', 90], ['heartglasses', 'face', 'Kính trái tim', 100],
    ['collar', 'neck', 'Vòng cổ chuông', 0], ['collar_duo', 'neck', 'Vòng cổ đôi', 120], ['bow', 'neck', 'Nơ cổ', 40], ['bandana', 'neck', 'Khăn bandana', 50], ['scarf', 'neck', 'Khăn len', 70], ['bell', 'neck', 'Dây chuyền chuông', 60],
    ['tshirt', 'body', 'Áo thun', 80], ['hoodie', 'body', 'Áo hoodie', 140], ['overalls', 'body', 'Yếm', 130], ['dress', 'body', 'Váy xòe', 150], ['sailor', 'body', 'Áo thủy thủ', 120],
    ['cape', 'back', 'Áo choàng', 160], ['wings', 'back', 'Cánh thiên thần', 200], ['backpack', 'back', 'Ba lô nhỏ', 110],
    ['beret', 'head', 'Mũ nồi', 80], ['cowboy', 'head', 'Mũ cao bồi', 110], ['witch', 'head', 'Mũ phù thủy', 120], ['tophat', 'head', 'Mũ chóp cao', 130], ['bunnyears', 'head', 'Bờm tai thỏ', 90], ['halo', 'head', 'Vòng thiên thần', 140], ['strawhat', 'head', 'Nón rơm', 70], ['wreathhead', 'head', 'Vòng hoa đội đầu', 100],
    ['monocle', 'face', 'Kính một mắt', 110], ['starglasses', 'face', 'Kính ngôi sao', 100], ['mustache', 'face', 'Râu ria', 80],
    ['tie', 'neck', 'Cà vạt', 60], ['pearls', 'neck', 'Chuỗi ngọc trai', 130], ['medal', 'neck', 'Huy chương', 100], ['lei', 'neck', 'Vòng hoa cổ', 90], ['tag', 'neck', 'Thẻ tên hình xương', 50],
    ['sweater', 'body', 'Áo len', 130], ['raincoat', 'body', 'Áo mưa', 120], ['tuxedo', 'body', 'Vest lịch lãm', 180], ['hero', 'body', 'Áo siêu nhân', 110], ['pajama', 'body', 'Đồ ngủ ngôi sao', 120],
    ['butterfly', 'back', 'Cánh bướm', 190], ['balloons', 'back', 'Chùm bóng bay', 150], ['sword', 'back', 'Kiếm ninja', 170],
  ].forEach(([id, slot, name, price]) => add('wear', slot, id, name, price));
  // 20 bộ quần áo mới (8 bộ cuối có hiệu ứng/animation)
  [['polo', 'Áo polo sọc', 90], ['plaid', 'Áo sơ mi ca-rô', 110], ['denim', 'Áo khoác jean', 140], ['chefcoat', 'Áo đầu bếp', 120], ['knight', 'Giáp hiệp sĩ', 190], ['pirate', 'Áo cướp biển', 130], ['puffer', 'Áo phao ấm', 150], ['tutu', 'Váy tutu ba lê', 160], ['poncho', 'Áo poncho', 120], ['labcoat', 'Áo blouse bác sĩ', 130], ['aodai', 'Áo dài hoa sen', 180], ['kimono', 'Kimono hoa', 170],
    ['rainbow', 'Áo cầu vồng chuyển động', 260], ['galaxy', 'Áo dải ngân hà', 280], ['flame', 'Áo lửa rực cháy', 270], ['iceparka', 'Áo tuyết lấp lánh', 260], ['ledsuit', 'Áo đèn LED neon', 290], ['bubble', 'Áo bong bóng', 250], ['sakura', 'Áo hoa anh đào rơi', 280], ['robot', 'Áo người máy', 270],
  ].forEach(([id, name, price]) => add('wear', 'body', id, name, price));
  // 15 kính mới (10 tĩnh + 5 có animation) và 10 phụ kiện lưng mới (5 tĩnh + 5 có animation) — wear4.js
  [['aviator', 'face', 'Kính phi công', 110], ['cateye', 'face', 'Kính mắt mèo', 100], ['square', 'face', 'Kính gọng vuông', 90], ['lennon', 'face', 'Kính tròn gọng vàng', 100], ['threed', 'face', 'Kính 3D', 80], ['halfmoon', 'face', 'Kính đọc sách', 90], ['swim', 'face', 'Kính bơi', 110], ['flower', 'face', 'Kính hoa cúc', 100], ['pixel', 'face', 'Kính pixel ngầu', 120], ['ski', 'face', 'Kính trượt tuyết', 130],
    ['mirror', 'face', 'Kính gương lấp lánh', 240], ['googly', 'face', 'Kính mắt tròn xoe', 230], ['neon', 'face', 'Kính neon đổi màu', 260], ['heartbeat', 'face', 'Kính trái tim đập', 250], ['radar', 'face', 'Kính radar quét', 270],
    ['guitar', 'back', 'Đàn guitar', 140], ['surfboard', 'back', 'Ván lướt sóng', 150], ['umbrella', 'back', 'Ô cắm lưng', 120], ['campgear', 'back', 'Ba lô cắm trại', 160], ['lollipop', 'back', 'Kẹo mút khổng lồ', 130],
    ['jetpack', 'back', 'Ba lô phản lực', 280], ['rotor', 'back', 'Cánh quạt trực thăng', 270], ['pinwheel', 'back', 'Chong chóng quay', 240], ['fairy', 'back', 'Cánh tiên lấp lánh', 290], ['raincloud', 'back', 'Đám mây mưa nhỏ', 250],
  ].forEach(([id, slot, name, price]) => add('wear', slot, id, name, price));
  // phụ kiện hiếm: chỉ nhận qua nhiệm vụ hành trình (hiện trong cửa hàng nhưng khóa)
  [['starhat', 'head', 'Mũ phép thuật sao băng'], ['neoncat', 'head', 'Tai mèo phát sáng'], ['beehat', 'head', 'Mũ ong bay'], ['vr', 'face', 'Kính VR'], ['masquerade', 'face', 'Mặt nạ dạ hội lấp lánh'], ['crystal', 'neck', 'Vòng cổ pha lê'], ['windscarf', 'neck', 'Khăn choàng bay trong gió'], ['dragonwing', 'back', 'Cánh rồng nhỏ'], ['firefly', 'back', 'Cánh đom đóm']].forEach(([id, slot, name]) => add('wear', slot, id, name, 300, { quest: true, free: false }));
  // bát ăn / bát uống
  [['bowl_red', 'Bát đỏ', 0], ['bowl_blue', 'Bát sứ xanh', 60], ['bowl_gold', 'Bát vàng', 160], ['bowl_fish', 'Bát hình cá', 120], ['bowl_paw', 'Bát dấu chân', 100], ['bowl_green', 'Bát xanh lá', 50], ['bowl_purple', 'Bát tím', 60], ['bowl_heart', 'Bát trái tim', 110], ['bowl_star', 'Bát ngôi sao', 120], ['bowl_dots', 'Bát chấm bi', 80]].forEach(([id, name, price]) => add('bowl', 'food', id, name, price));
  [['water_blue', 'Bát nước xanh', 0], ['water_glass', 'Bát nước thủy tinh', 60], ['water_mug', 'Cốc nước', 80], ['water_pink', 'Bát nước hồng', 70], ['water_fountain', 'Đài phun nước', 180], ['water_mint', 'Cốc bạc hà', 70], ['water_heart', 'Bát nước trái tim', 110], ['water_star', 'Bát nước ngôi sao', 120], ['water_dots', 'Bát nước chấm bi', 80], ['water_orange', 'Bát nước cam', 60]].forEach(([id, name, price]) => add('bowl', 'water', id, name, price));
  // chủ đề quốc gia: mua cả bộ 3 lựa chọn màu, 2.000 xu / quốc gia
  THEME_GROUPS.forEach(g => add('decor', 'theme', 'th_' + g.id, 'Chủ đề ' + g.name, 2000, { group: g.id, desc: g.desc }));
  // nền bàn phím trong game: dấu chân tặng sẵn, 8 nền còn lại 888 xu
  [['kb_paw', 'Dấu chân thú cưng', 0], ['kb_dots', 'Chấm bi & sao nhỏ', 888], ['kb_gingham', 'Ca-rô & trái tim', 888], ['kb_cloud', 'Mây & cầu vồng', 888], ['kb_flower', 'Hoa cúc nhỏ', 888], ['kb_candy', 'Kẹo & bánh quy', 888], ['kb_sea', 'Biển & cá nhỏ', 888], ['kb_leaf', 'Lá xanh rừng', 888], ['kb_star', 'Sao đêm', 888]].forEach(([id, name, price]) => add('kbd', 'kbd', id, name, price));
  // giường mèo
  [['bed_round', 'Giường tròn hồng', 0, 1], ['bed_box', 'Hộp carton', 50, 1.1], ['bed_basket', 'Giỏ mây', 90, 1.25], ['bed_heart', 'Giường trái tim', 120, 1.4], ['bed_cloud', 'Giường đám mây', 140, 1.6], ['bed_donut', 'Giường bánh donut', 160, 1.8], ['bed_wood', 'Giường gỗ có gối', 200, 2.1], ['bed_sofa', 'Sofa mini', 220, 2.4]].forEach(([id, name, price, rest]) => add('bed', 'bed', id, name, price, { rest }));
  // đồ chơi (bonus = số điểm vui thêm mỗi lần chơi)
  [['toy_ball', 'Quả bóng', 0, 0], ['toy_yarn', 'Cuộn len', 40, 2], ['toy_mouse', 'Chuột bông', 60, 3], ['toy_duck', 'Vịt cao su', 80, 4], ['toy_bone', 'Xương cao su', 70, 4], ['toy_wand', 'Cần câu lông vũ', 120, 6], ['toy_feather', 'Lông vũ bay', 50, 3], ['toy_rope', 'Dây thừng kéo co', 70, 4], ['toy_frisbee', 'Đĩa bay', 90, 4], ['toy_chicken', 'Gà cao su', 100, 5], ['toy_cube', 'Khối xếp hình', 110, 5], ['toy_robot', 'Robot đồ chơi', 140, 6]].forEach(([id, name, price, bonus]) => add('toy', 'toy', id, name, price, { bonus }));
  [['toy_fish', 'Cá bông', 4], ['toy_bear', 'Gấu bông', 5], ['toy_cheese', 'Miếng phô mai', 4], ['toy_star', 'Ngôi sao nhún', 5], ['toy_bell', 'Chuông vàng', 4], ['toy_carrot', 'Cà rốt vải', 5]].forEach(([id, name, bonus]) => add('toy', 'toy', id, name, 0, { bonus, drop: true })); // đồ chơi sưu tầm: chỉ nhận được từ mini game
  // quà & đồ ăn dùng 1 lần
  [['pate', 'Pate cá hồi', 30, 'Cho ăn: +50 no, +8 vui'], ['snack_bone', 'Xương gặm thơm', 25, 'Thưởng: +24 vui, +8 no'], ['milk', 'Sữa dê ấm', 20, 'Uống: +50 nước, +5 vui, bé lớn nhanh hơn (≈3 giờ tuổi, tối đa 4 lần/ngày)'], ['tuna', 'Cá ngừ hộp', 35, 'Cho ăn: +45 no, +14 vui'], ['cake', 'Bánh kem mini', 30, 'Thưởng: +34 vui, +6 no'], ['coconut', 'Nước dừa mát', 25, 'Uống: +46 nước, +10 vui, +4 no']].forEach(([id, name, price, desc]) => add('gift', 'gift', id, name, price, { consumable: true, desc }));

  // đồ ăn cao cấp: kind 'treat' = thanh thưởng, 'feed' = pate / túi hạt. fx = điểm cộng (no, vui, hygiene, age = giờ tuổi lớn nhanh); by = chênh lệch theo loài
  const FOODS = [
    ['f_stick_salmon', 'treat', 'Thanh treat cá hồi', 20, '🍢', { sat: 6, mood: 22 }, { dog: { mood: -6 } }, ['stick', '#f28c6a', 'fish']],
    ['f_stick_beef', 'treat', 'Thanh treat bò nướng', 22, '🍢', { sat: 6, mood: 20 }, { cat: { mood: -5 }, dog: { mood: 6 } }, ['stick', '#b5573a', 'meat']],
    ['f_stick_chicken', 'treat', 'Thanh treat gà sấy', 20, '🍢', { sat: 8, mood: 20 }, {}, ['stick', '#f0c070', 'chicken']],
    ['f_cream', 'treat', 'Kem sữa dinh dưỡng', 30, '🍼', { sat: 4, mood: 14, age: 2 }, { cat: { mood: 8 } }, ['tube', '#f4a6b8', 'milk']],
    ['f_dental', 'treat', 'Bánh quy sạch răng', 24, '🍪', { sat: 4, mood: 12, hyg: 10 }, { dog: { hyg: 4 } }, ['biscuit', '#8fd6a0', 'leaf']],
    ['f_tuna_can', 'feed', 'Pate cá ngừ cao cấp', 40, '🥫', { sat: 52, mood: 10 }, { cat: { mood: 8 } }, ['can', '#6ea8e0', 'fish']],
    ['f_beef_stew', 'feed', 'Pate bò hầm rau củ', 40, '🥫', { sat: 52, mood: 10 }, { dog: { mood: 8 } }, ['can', '#b5573a', 'meat']],
    ['f_mix', 'feed', 'Hạt tổng hợp 5 vị', 55, '🥣', { sat: 48, mood: 8, age: 1 }, {}, ['bag', '#f2a64d', 'mix']],
    ['f_salmon_bag', 'feed', 'Hạt cá hồi nguyên chất', 65, '🐟', { sat: 54, mood: 12, age: 2 }, { cat: { sat: 4, mood: 4 } }, ['bag', '#f28c6a', 'fish']],
    ['f_chicken_rice', 'feed', 'Cơm gà rau củ', 45, '🍗', { sat: 58, mood: 6 }, { dog: { mood: 6 } }, ['bag', '#f0c070', 'chicken']],
    ['f_growth', 'feed', 'Hạt dinh dưỡng tăng trưởng', 90, '🌱', { sat: 40, mood: 5, age: 6 }, {}, ['bag', '#7fcf7a', 'leaf']],
    ['f_gourmet', 'feed', 'Set đồ ăn thượng hạng', 120, '🎁', { sat: 60, mood: 22, age: 3 }, {}, ['box', '#8a6fd6', 'star']],
    ['f_oat_cookie', 'treat', 'Bánh yến mạch', 30, '🍪', { sat: 8, mood: 8, en: 10 }, {}, ['biscuit', '#d8b07a', 'mix']],
    ['f_warm_milk', 'treat', 'Sữa ấm mật ong', 35, '🥛', { sat: 4, mood: 10, en: 14 }, { cat: { en: 2 } }, ['tube', '#f6e3b0', 'milk']],
    ['f_stew_power', 'feed', 'Thịt hầm tăng lực', 60, '🍲', { sat: 42, mood: 6, en: 18 }, {}, ['can', '#d9803a', 'meat']],
    ['f_energy_mix', 'feed', 'Hạt nạp năng lượng', 85, '⚡', { sat: 36, mood: 6, en: 26 }, {}, ['bag', '#ffd24d', 'star']],
  ];
  FOODS.forEach(([id, kind, name, price, em, fx, by, art]) => add('food', kind, id, name, price, { consumable: true, kind, em, fx, by, art }));
  const foodFx = (it, form) => { const o = Object.assign({ sat: 0, mood: 0, hyg: 0, age: 0, en: 0 }, it.fx); const d = (it.by && it.by[form]) || {}; Object.keys(d).forEach(k => { o[k] = (o[k] || 0) + d[k]; }); return o; };

  const BY_ID = {}; items.forEach(i => { BY_ID[i.id] = i; });

  // nhiệm vụ mỗi ngày (type = loại hành động; 'game' = số ván mini game; 'both' = số người đã chăm hôm nay)
  const MISSIONS = [
    { id: 'm_feed', role: 'tummy', label: 'Cho bé ăn 1 lần', type: 'feed', target: 1, reward: 25 },
    { id: 'm_water', role: 'tummy', label: 'Cho bé uống nước', type: 'water', target: 1, reward: 15 },
    { id: 'm_brush', role: 'tummy', label: 'Chải lông cho bé', type: 'brush', target: 1, reward: 20 },
    { id: 'm_play', role: 'heart', label: 'Chơi đùa với bé', type: 'play', target: 1, reward: 25 },
    { id: 'm_cuddle', role: 'heart', label: 'Vuốt ve bé 2 lần', type: 'cuddle', target: 2, reward: 20 },
    { id: 'm_walk', role: 'heart', label: 'Dắt bé đi dạo', type: 'walk', target: 1, reward: 40 },
    { id: 'm_game', role: 'any', label: 'Chơi 1 ván mini game', type: 'game', target: 1, reward: 30 },
    { id: 'm_both', role: 'any', label: 'Cả hai cùng chăm bé hôm nay', type: 'both', target: 2, reward: 30 },
  ];
  // nhiệm vụ tích lũy (cả hành trình): m = chỉ số, toy = tặng 1 đồ chơi sưu tầm chưa có (ít thôi)
  const GOALS = [
    { id: 'g_feed1', m: 'feed', target: 1, label: 'Lần đầu cho bé ăn', reward: 20 },
    { id: 'g_feed10', m: 'feed', target: 10, label: 'Cho bé ăn 10 lần', reward: 75 },
    { id: 'g_feed30', m: 'feed', target: 30, label: 'Cho bé ăn 30 lần', reward: 135 },
    { id: 'g_feed60', m: 'feed', target: 60, label: 'Cho bé ăn 60 lần', reward: 210 },
    { id: 'g_feed100', m: 'feed', target: 100, label: 'Cho bé ăn 100 lần', reward: 300, wear: 'beehat' },
    { id: 'g_feed200', m: 'feed', target: 200, label: 'Cho bé ăn 200 lần', reward: 480 },
    { id: 'g_feed400', m: 'feed', target: 400, label: 'Cho bé ăn 400 lần', reward: 750, toy: true },
    { id: 'g_water5', m: 'water', target: 5, label: 'Cho bé uống nước 5 lần', reward: 45 },
    { id: 'g_water20', m: 'water', target: 20, label: 'Cho bé uống nước 20 lần', reward: 90 },
    { id: 'g_water50', m: 'water', target: 50, label: 'Cho bé uống nước 50 lần', reward: 165 },
    { id: 'g_water100', m: 'water', target: 100, label: 'Cho bé uống nước 100 lần', reward: 270, wear: 'crystal' },
    { id: 'g_water200', m: 'water', target: 200, label: 'Cho bé uống nước 200 lần', reward: 450 },
    { id: 'g_bath3', m: 'bath', target: 3, label: 'Tắm cho bé 3 lần', reward: 60 },
    { id: 'g_bath10', m: 'bath', target: 10, label: 'Tắm cho bé 10 lần', reward: 120 },
    { id: 'g_bath25', m: 'bath', target: 25, label: 'Tắm cho bé 25 lần', reward: 225 },
    { id: 'g_bath50', m: 'bath', target: 50, label: 'Tắm cho bé 50 lần', reward: 375, wear: 'windscarf' },
    { id: 'g_bath100', m: 'bath', target: 100, label: 'Tắm cho bé 100 lần', reward: 600 },
    { id: 'g_brush3', m: 'brush', target: 3, label: 'Chải lông cho bé 3 lần', reward: 60 },
    { id: 'g_brush10', m: 'brush', target: 10, label: 'Chải lông cho bé 10 lần', reward: 120 },
    { id: 'g_brush25', m: 'brush', target: 25, label: 'Chải lông cho bé 25 lần', reward: 225 },
    { id: 'g_brush50', m: 'brush', target: 50, label: 'Chải lông cho bé 50 lần', reward: 375, wear: 'neoncat' },
    { id: 'g_brush100', m: 'brush', target: 100, label: 'Chải lông cho bé 100 lần', reward: 600 },
    { id: 'g_play5', m: 'play', target: 5, label: 'Chơi đùa với bé 5 lần', reward: 75 },
    { id: 'g_play15', m: 'play', target: 15, label: 'Chơi đùa với bé 15 lần', reward: 135 },
    { id: 'g_play40', m: 'play', target: 40, label: 'Chơi đùa với bé 40 lần', reward: 255 },
    { id: 'g_play80', m: 'play', target: 80, label: 'Chơi đùa với bé 80 lần', reward: 420, wear: 'firefly' },
    { id: 'g_play150', m: 'play', target: 150, label: 'Chơi đùa với bé 150 lần', reward: 675 },
    { id: 'g_cuddle10', m: 'cuddle', target: 10, label: 'Vuốt ve bé 10 lần', reward: 75 },
    { id: 'g_cuddle30', m: 'cuddle', target: 30, label: 'Vuốt ve bé 30 lần', reward: 150 },
    { id: 'g_cuddle70', m: 'cuddle', target: 70, label: 'Vuốt ve bé 70 lần', reward: 270 },
    { id: 'g_cuddle150', m: 'cuddle', target: 150, label: 'Vuốt ve bé 150 lần', reward: 450 },
    { id: 'g_cuddle300', m: 'cuddle', target: 300, label: 'Vuốt ve bé 300 lần', reward: 750, toy: true },
    { id: 'g_walk3', m: 'walk', target: 3, label: 'Dắt bé đi dạo 3 lần', reward: 105 },
    { id: 'g_walk10', m: 'walk', target: 10, label: 'Dắt bé đi dạo 10 lần', reward: 195 },
    { id: 'g_walk25', m: 'walk', target: 25, label: 'Dắt bé đi dạo 25 lần', reward: 330 },
    { id: 'g_walk50', m: 'walk', target: 50, label: 'Dắt bé đi dạo 50 lần', reward: 525 },
    { id: 'g_walk100', m: 'walk', target: 100, label: 'Dắt bé đi dạo 100 lần', reward: 825 },
    { id: 'g_care30', m: 'care', target: 30, label: 'Chăm bé tổng cộng 30 lần', reward: 150 },
    { id: 'g_care100', m: 'care', target: 100, label: 'Chăm bé tổng cộng 100 lần', reward: 300 },
    { id: 'g_care250', m: 'care', target: 250, label: 'Chăm bé tổng cộng 250 lần', reward: 525 },
    { id: 'g_care500', m: 'care', target: 500, label: 'Chăm bé tổng cộng 500 lần', reward: 900, wear: 'dragonwing' },
    { id: 'g_care1000', m: 'care', target: 1000, label: 'Chăm bé tổng cộng 1.000 lần', reward: 1500, toy: true },
    { id: 'g_bond2', m: 'bond', target: 2, label: 'Gắn kết đạt cấp 2', reward: 60 },
    { id: 'g_bond4', m: 'bond', target: 4, label: 'Gắn kết đạt cấp 4', reward: 150 },
    { id: 'g_bond6', m: 'bond', target: 6, label: 'Gắn kết đạt cấp 6', reward: 270 },
    { id: 'g_bond8', m: 'bond', target: 8, label: 'Gắn kết đạt cấp 8', reward: 450 },
    { id: 'g_bond10', m: 'bond', target: 10, label: 'Gắn kết đạt cấp 10', reward: 750, toy: true },
    { id: 'g_days3', m: 'days', target: 3, label: 'Nuôi bé tròn 3 ngày', reward: 90 },
    { id: 'g_days7', m: 'days', target: 7, label: 'Nuôi bé tròn 7 ngày', reward: 180 },
    { id: 'g_days14', m: 'days', target: 14, label: 'Nuôi bé tròn 14 ngày', reward: 300 },
    { id: 'g_days21', m: 'days', target: 21, label: 'Nuôi bé tròn 21 ngày', reward: 450 },
    { id: 'g_days30', m: 'days', target: 30, label: 'Nuôi bé tròn 30 ngày', reward: 675, wear: 'masquerade' },
    { id: 'g_days60', m: 'days', target: 60, label: 'Nuôi bé tròn 60 ngày', reward: 1050 },
    { id: 'g_days100', m: 'days', target: 100, label: 'Nuôi bé tròn 100 ngày', reward: 1800, toy: true },
    { id: 'g_kid', m: 'stage', target: 1, label: 'Bé lớn thành Bé con', reward: 120 },
    { id: 'g_teen', m: 'stage', target: 2, label: 'Bé lớn thành Thiếu niên', reward: 300, toy: true },
    { id: 'g_adult', m: 'stage', target: 3, label: 'Bé lớn thành Trưởng thành', reward: 600, wear: 'starhat' },
    { id: 'g_game1', m: 'game', target: 1, label: 'Lần đầu chơi mini game', reward: 40 },
    { id: 'g_game5', m: 'game', target: 5, label: 'Chơi 5 ván mini game', reward: 105 },
    { id: 'g_game15', m: 'game', target: 15, label: 'Chơi 15 ván mini game', reward: 225, toy: true },
    { id: 'g_game30', m: 'game', target: 30, label: 'Chơi 30 ván mini game', reward: 330 },
    { id: 'g_game60', m: 'game', target: 60, label: 'Chơi 60 ván mini game', reward: 525, wear: 'vr' },
    { id: 'g_game100', m: 'game', target: 100, label: 'Chơi 100 ván mini game', reward: 750 },
    { id: 'g_cook3', m: 'g_cook', target: 3, label: 'Chơi Đầu bếp siêu cấp 3 ván', reward: 90 },
    { id: 'g_cook10', m: 'g_cook', target: 10, label: 'Chơi Đầu bếp siêu cấp 10 ván', reward: 180 },
    { id: 'g_cook25', m: 'g_cook', target: 25, label: 'Chơi Đầu bếp siêu cấp 25 ván', reward: 330 },
    { id: 'g_buy1', m: 'buy', target: 1, label: 'Mua món đồ đầu tiên', reward: 45 },
    { id: 'g_buy5', m: 'buy', target: 5, label: 'Mua 5 món ở cửa hàng', reward: 150 },
    { id: 'g_buy10', m: 'buy', target: 10, label: 'Mua 10 món ở cửa hàng', reward: 240 },
    { id: 'g_buy20', m: 'buy', target: 20, label: 'Mua 20 món ở cửa hàng', reward: 390 },
    { id: 'g_buy40', m: 'buy', target: 40, label: 'Mua 40 món ở cửa hàng', reward: 630 },
    { id: 'g_equip1', m: 'equip', target: 1, label: 'Lần đầu thay đồ cho bé', reward: 40 },
    { id: 'g_equip10', m: 'equip', target: 10, label: 'Thay đồ cho bé 10 lần', reward: 105 },
    { id: 'g_equip30', m: 'equip', target: 30, label: 'Thay đồ cho bé 30 lần', reward: 210 },
    { id: 'g_home1', m: 'home', target: 1, label: 'Lần đầu sắp xếp lại nhà', reward: 40 },
    { id: 'g_home10', m: 'home', target: 10, label: 'Sắp xếp lại nhà 10 lần', reward: 105 },
    { id: 'g_home30', m: 'home', target: 30, label: 'Sắp xếp lại nhà 30 lần', reward: 210 },
    { id: 'g_chat5', m: 'chat', target: 5, label: 'Nhắn 5 tin cho bạn đồng hành', reward: 60 },
    { id: 'g_chat20', m: 'chat', target: 20, label: 'Nhắn 20 tin cho bạn đồng hành', reward: 120 },
    { id: 'g_chat50', m: 'chat', target: 50, label: 'Nhắn 50 tin cho bạn đồng hành', reward: 210 },
    { id: 'g_chat100', m: 'chat', target: 100, label: 'Nhắn 100 tin cho bạn đồng hành', reward: 330 },
  ];
  // nhóm nhiệm vụ hành trình theo chỉ số: mỗi nhóm là MỘT ô, nhận thưởng lần lượt theo các mốc tăng dần
  const TRACKS = [['feed', '🍖', 'Cho bé ăn'], ['water', '💧', 'Cho bé uống nước'], ['bath', '🛁', 'Tắm cho bé'], ['brush', '🪮', 'Chải lông cho bé'], ['play', '🎾', 'Chơi đùa với bé'], ['cuddle', '🤗', 'Vuốt ve bé'], ['walk', '🌳', 'Dắt bé đi dạo'], ['care', '💞', 'Chăm bé tổng cộng'], ['bond', '💗', 'Gắn kết'], ['days', '📅', 'Số ngày nuôi bé'], ['stage', '🌱', 'Bé lớn lên'], ['game', '🎮', 'Chơi mini game'], ['g_cook', '🍳', 'Đầu bếp siêu cấp'], ['buy', '🛍️', 'Mua đồ ở cửa hàng'], ['equip', '👕', 'Thay đồ cho bé'], ['home', '🏠', 'Sắp xếp lại nhà'], ['chat', '💬', 'Nhắn tin cho bạn đồng hành']];
  // xu nhận được mỗi lần chăm
  const REWARD = { feed: 4, feed_pate: 4, treat: 3, treat_bone: 3, water: 2, water_milk: 2, bath: 6, brush: 4, play: 4, cuddle: 2, walk: 10, sleep: 0 };
  // mini game: xu tối đa mỗi ván, hệ số điểm → xu, trần mỗi ngày
  const GAMES = { catch: { name: 'Hứng bánh quy', rate: 1, max: 35, lv: 5 }, memory: { name: 'Lật hình ghép đôi', rate: 0.4, max: 40, lv: 8 }, whack: { name: 'Bắt chuột nghịch ngợm', rate: 1, max: 35, only: 'cat', lv: 10 }, squirrel: { name: 'Bắt sóc nghịch ngợm', rate: 1, max: 35, only: 'dog', lv: 10 }, cook: { name: 'Đầu bếp siêu cấp', rate: 0.35, max: 40, lv: 12 } };
  const GAME_SYSTEM_LV = 5; // hệ thống mini game mở khi một trong hai người chăm đạt cấp này
  const GAME_DAILY_CAP = 150;
  const AD = { daily: 5, coins: 40, minWatchMs: 4000, cooldownMs: 15000 };   // quảng cáo thưởng: số lượt/ngày, xu mỗi lượt, thời gian xem tối thiểu, nghỉ giữa các lượt
  const START_COINS = 120;
  // lớn lên theo thời gian thật: g = tuổi / days; mỗi mốc [id, tên, icon, g bắt đầu]
  const GROW = { days: 30, stages: [['baby', 'Sơ sinh', '🍼', 0], ['kid', 'Bé con', '🐣', .1], ['teen', 'Thiếu niên', '🐾', .33], ['adult', 'Trưởng thành', '⭐', .7]] };


  /* ---------- hồ sơ người chăm: avatar, khung, cấp độ ---------- */
  const AVATARS = [['bear', 'Gấu nâu', 1], ['bunny', 'Thỏ hồng', 1], ['chick', 'Gà con', 1], ['panda', 'Gấu trúc', 3], ['fox', 'Cáo cam', 5], ['frog', 'Ếch xanh', 7], ['penguin', 'Cánh cụt', 9], ['whale', 'Cá voi', 12], ['unicorn', 'Kỳ lân', 15], ['dragon', 'Rồng con', 20], ['astro', 'Phi hành gia', 25], ['crown', 'Hoàng tử mèo', 30]];
  const FRAMES = [['plain', 'Viền nâu', 1], ['mint', 'Viền bạc hà', 2], ['sun', 'Viền nắng', 6], ['gold', 'Viền vàng', 10], ['rose', 'Viền hoa hồng', 14], ['rainbow', 'Viền cầu vồng', 18], ['neon', 'Viền neon', 25]];
  const TITLES = [[1, 'Người mới nhập môn'], [3, 'Bạn nhỏ của bé'], [6, 'Bảo mẫu tập sự'], [10, 'Người chăm chỉ'], [14, 'Cha mẹ tâm lý'], [18, 'Chuyên gia thú cưng'], [22, 'Bậc thầy chăm bé'], [26, 'Huyền thoại'], [30, 'Thần hộ mệnh của bé']];
  const MAX_LEVEL = 30;
  const xpNeed = (lv) => 40 + 20 * lv;                 // xp để lên từ cấp lv lên lv+1
  const xpTotal = (lv) => { let s = 0; for (let i = 1; i < lv; i++) s += xpNeed(i); return s; };
  const levelOf = (xp) => { let L = 1; while (L < MAX_LEVEL && xp >= xpTotal(L + 1)) L++; return L; };
  const titleOf = (lv) => { let t = TITLES[0][1]; TITLES.forEach(x => { if (lv >= x[0]) t = x[1]; }); return t; };
  const levelReward = (lv) => ({ coins: 20 + lv * 10, toy: lv === 5 || lv === 12 || lv === 20 || lv === 28 });
  const PROFILE = { AVATARS, FRAMES, TITLES, MAX_LEVEL, xpNeed, xpTotal, levelOf, titleOf, levelReward };
  return { PROFILE, THEMES, THEME_GROUPS, WALL_COLORS, FLOORS, DECOR_SLOTS, WEAR_SLOTS, items, BY_ID, foodFx, MISSIONS, GOALS, TRACKS, REWARD, GAMES, GAME_SYSTEM_LV, GAME_DAILY_CAP, AD, START_COINS, GROW };
});
