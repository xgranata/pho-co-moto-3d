# Phố Cổ Moto

Đua xe máy trong phố cổ Hà Nội. Trang tĩnh, mở bằng trình duyệt. Không cần cài đặt, không cần bundler.

![Phố Cổ Moto](docs/images/step-08-play.png)

Chơi online: [https://xgranata.github.io/pho-co-moto-3d/](https://xgranata.github.io/pho-co-moto-3d/)

Mã nguồn: [https://github.com/xgranata/pho-co-moto-3d](https://github.com/xgranata/pho-co-moto-3d)

## Chơi

Máy tính: `W` hoặc mũi tên lên để ga, `S` hoặc mũi tên xuống để phanh, `A`/`D` hoặc mũi tên trái/phải để lái.

Điện thoại: nút Trái, Phải, Phanh, Ga trên màn hình.

Theo mũi tên vàng. Lái qua 18 vòng vàng. Phanh khi cua. Về đích trước khi hết 200 giây. Va chạm bị trừ điểm.

## Chạy local

Mở thư mục game bằng một server tĩnh. Đừng mở `index.html` trực tiếp, vì trình duyệt chặn module khi chạy từ `file://`.

```bash
python3 -m http.server 8765
```

Rồi vào `http://127.0.0.1:8765`.

Three.js r170 nằm trong `vendor/three.module.js`. Mọi đường dẫn đều tương đối, nên repo chạy được trên GitHub Pages, kể cả khi nằm trong thư mục con.

## Tài liệu

- Hướng dẫn 8 bước: [docs/HUONG-DAN.md](docs/HUONG-DAN.md)
- Prompt từng bước: [prompts/](prompts/)
- Thread X soạn sẵn, chưa đăng: [docs/X-THREAD.md](docs/X-THREAD.md)

Bộ prompt lấy từ bài của [@cryptowluha](https://x.com/cryptowluha/status/2136446577828856049). Phần tiếng Anh trong `prompts/` là nguyên văn trên 8 trang đó. Phần dùng cho game này chỉ thay ý tưởng.

## English

Phố Cổ Moto is a static Three.js motorbike race through Hanoi's Old Quarter. Play it at [https://xgranata.github.io/pho-co-moto-3d/](https://xgranata.github.io/pho-co-moto-3d/). Source: [https://github.com/xgranata/pho-co-moto-3d](https://github.com/xgranata/pho-co-moto-3d). Open it with a local static server, or host the folder as-is. Keyboard: WASD or arrows. Phone: on-screen buttons. Ride through 18 gold rings before the 200 second timer ends.

The eight prompts, the Vietnamese tutorial, and the unposted X thread are linked above. MIT license: [LICENSE](LICENSE).
