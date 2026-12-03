# Chung Một Bé 🐾 (Pet Duo)

Game nuôi thú cưng **real-time cho 2 người**: cùng nuôi chung **một bé mèo hoặc chó**, mỗi người giữ một vai và chỉ thấy số liệu của vai mình.
Phong cách: thú cưng chibi viền nâu dày, màu ấm, có đổ bóng khối và nét lông; giao diện nhãn dán kem + tím tro, chữ tiêu đề trắng viền nâu (phông Baloo 2, đủ tiếng Việt). Cảnh nhà đổi sáng/chiều/tối theo giờ thật trên máy.

## Chạy thử

```bash
cd pet-duo
node server.js            # mở http://localhost:3000  (cần Node >= 18, không cần cài thư viện)
```

- Thử một mình: mở 2 cửa sổ trình duyệt (một cửa sổ thường + một cửa sổ ẩn danh), người 1 tạo bé, người 2 nhập mã phòng.
- Chơi với người khác: cần chạy server ở nơi cả hai truy cập được (cùng Wi-Fi: dùng `http://<IP máy>:3000`, hoặc đưa lên một host chạy Node như Render/Railway/Fly...). Không chạy được trên host tĩnh (GitHub Pages/Vercel tĩnh) vì cần server giữ trạng thái.
- `PORT=8080 node server.js` đổi cổng. `PET_SPEED=60 node server.js` cho thời gian chạy nhanh 60 lần (để thử). Mặc định là tốc độ thật.
- Dữ liệu lưu ở `data/rooms.json` (bị `.gitignore`).

## Bản chơi thử 1 file (không cần server)

```bash
python3 demo/build-demo.py chung-mot-be-demo.html   # dựng 1 file HTML chạy ngay trong trình duyệt
```
Server được giả lập trong trang (`demo/demo-shim.js`), bạn đồng hành là bot "Bạn Mochi", thời gian chạy nhanh ×30. Dùng để xem thử hoặc đưa lên host tĩnh. Luật trong shim phải khớp `server.js`.

## Mở đầu: quyển sách "Chung Một Bé"

Bấm **Mở sách**: bìa sách (vuốt sang trái hoặc chạm để mở) → các trang **tranh toàn khung kiểu sách vải** (cảnh pastel phẳng, nhân vật là hình dán có viền trắng, biển tên cắm cọc) kể chuyện bạn đến tiệm thú cưng → chạm cánh cửa chọn **Khu Chó / Khu Mèo** → **6 lồng, 6 giống** (nút "Lô khác" đổi lô) → 3 trang hướng dẫn → chọn vai → trang **Sổ nhận nuôi**: cây bút viết tên bé, đóng dấu → **gập sách lại** → chọn **không gian sống** (chủ đề, màu tường, sàn, đồ trang trí tặng sẵn) → vào nhà. Người được mời xem 3 trang hướng dẫn một lần.

## Trong nhà

- **Bé lớn lên theo thời gian thật**: nhận về ở tiệm là bé sơ sinh (đầu to, mắt to, thân bé), lớn qua 4 giai đoạn Sơ sinh → Bé con → Thiếu niên → Trưởng thành trong 30 ngày thật: Bé con từ ngày 3, Thiếu niên từ ngày 10, Trưởng thành từ ngày 21 (chỉnh ở `GROW` trong `catalog.js`). Lên giai đoạn có thông báo, nhật ký và hiệu ứng.
- **Bé biết di chuyển**: đi quanh nhà, làm nũng (giơ tay, nghiêng đầu), nhìn quanh, vươn vai, đánh hơi bát, chơi đồ chơi… Ngủ thì tự về giường.
- **Mỗi hành động có hoạt ảnh riêng**: cho ăn/uống (tay đổ hạt/nước vào bát, bé bò ra ăn dần), ném bánh quy (bé nhảy lên đớp, thả xuống đất rồi ăn từng miếng), chải lông (lược chải, lông bay), tắm (vòi sen, bọt xà phòng, bé lắc nước), chơi (ném đồ chơi bé đuổi theo / cần câu lông vũ), vuốt ve, đi dạo (chạy ra khỏi khung rồi quay về).
- **Cửa hàng** (xu dùng chung): đồ trang trí nhà (23 món, 6 ô), quần áo & phụ kiện (24 món, 5 vị trí, chọn màu), bát ăn/bát nước, đồ chơi, quà dùng một lần (pate, xương, sữa). **Tủ đồ** để mặc/đổi. **Chỉnh nhà** bất cứ lúc nào.
- **Kiếm xu**: chăm bé (mỗi lần vài xu), **nhiệm vụ hằng ngày** (8 nhiệm vụ, nhận thưởng), **3 mini game** (hứng bánh quy, lật hình ghép đôi, bắt chuột; trần 150 xu/ngày).
- Giao diện gọn một màn hình: khung cảnh cố định, bên dưới là các mục bấm hoặc vuốt ngang (Chăm bé · Bạn ấy · Nhật ký · Chat).

## Luật chơi

| Vai | Chăm | Chỉ số (chỉ người giữ vai thấy số) |
|---|---|---|
| 🍖 Quản gia bụng | Cho ăn, bánh thưởng, uống nước, tắm, chải lông | No bụng · Nước uống · Sạch sẽ |
| 💗 Bạn đồng hành | Chơi, vuốt ve, đi dạo, ru ngủ / đánh thức | Vui vẻ · Năng lượng · Được yêu |

- Chỉ số **giảm theo đồng hồ thật, cả khi không ai online** (đói sau ~10 giờ, khát ~8 giờ, thức 14 giờ thì kiệt sức...). Bé ngủ thì giảm chậm và hồi năng lượng (~6 giờ).
- Hai vai **phụ thuộc nhau**: đi dạo làm bé khát và bẩn (người kia phải cho uống/tắm), bánh thưởng làm bé vui, tắm làm bé hơi giận, bé ngủ thì người lo bụng không cho ăn được...
- Bạn không thấy số của vai kia, chỉ thấy **bé biểu hiện ra sao** (bụng kêu, bốc mùi, rơi nước mắt, ngáp...) và nhắn tin / bấm "nhắc" để phối hợp.
- **Tính cách** hình thành theo cách hai bạn chăm: bỏ bê phần của ai thì bé lệch về hướng đó (Thiên thần, Quý tộc lạnh lùng, Cậu ấm đòi ăn, Nhóc hoang dã, Ủ dột...).
- **Gắn kết**: tăng khi cả hai cùng online và khi chăm phối hợp trong 10 phút.
- Chưa có người thứ 2 vào phòng thì chỉ số của vai còn trống đứng yên.

## Thú cưng

25 giống (10 mèo, 15 chó) và nhiều dòng màu mỗi giống: Mèo ta, Anh lông ngắn, Ba Tư, Xiêm, Maine Coon, Scottish Fold, Bengal, Ragdoll, Sphynx, Munchkin; Shiba, Corgi, Golden, Labrador, Husky, Pug, Poodle, Chihuahua, Dalmatian, Béc-giê Đức, Phú Quốc, Samoyed, Bulldog Pháp, Beagle, chó ta.
Toàn bộ vẽ bằng SVG trong `public/pets.js`: đầu tròn + thân nhỏ, nét lông, bóng khối; quần áo/phụ kiện mặc theo từng vị trí (mũ, kính, cổ, áo, lưng).

## Cấu trúc

- `server.js` — server Node thuần (HTTP + SSE), lưu JSON. Luật chơi nằm ở `public/core.js` + `public/catalog.js` (dùng chung với bản chơi thử).
- `public/pets.js` — dữ liệu 25 giống + bộ vẽ SVG. `decor.js` — nhà, đồ trang trí, bát, đồ chơi, dụng cụ chăm bé. `stage.js` — điều khiển hoạt ảnh của bé.
- `public/shop.js` (cửa hàng, tủ đồ, chỉnh nhà, nhiệm vụ), `games.js` (mini game), `app.js` (màn chơi chính).
- `public/book.js` + `scenes.js` + `book.css` — quyển sách mở đầu và các trang tranh.
- `demo/` — bản chơi thử 1 file không cần server.

## Bản công khai (chơi chung với người thật)

`index.html` (gốc repo) là bản dựng nối Firebase (cùng project với game ném mũ): `python3 demo/build-demo.py index.html public`.
Muốn chạy được cần dán `firestore-petduo.rules` vào Firebase console → Firestore → Rules (đã bật đăng nhập ẩn danh sẵn).
Link GitHub Pages: https://tracuerboo-lgtm.github.io/chung-mot-be/
