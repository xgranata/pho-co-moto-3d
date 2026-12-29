# 8 prompt làm game 3D: đua xe máy phố cổ Hà Nội

Người ta bảo chỉ cần 8 prompt là có một game 3D chơi được từ đầu đến cuối. Tôi lấy đúng bộ prompt trong bài của [@cryptowluha](https://x.com/cryptowluha/status/2136446577828856049), đổi ý tưởng thành một cuộc đua xe máy trong phố cổ Hà Nội, và làm thật từng bước. Mỗi bước một commit. Chỗ nào prompt giúp thì ghi. Chỗ nào game vẫn hỏng thì cũng ghi.

Kết quả là **Phố Cổ Moto**: một trang tĩnh, mở bằng trình duyệt, lái bằng bàn phím hoặc nút trên điện thoại. Không có bundler. Three.js nằm sẵn trong repo.

Chơi: [https://xgranata.github.io/pho-co-moto-3d/](https://xgranata.github.io/pho-co-moto-3d/)

Mã nguồn: [https://github.com/xgranata/pho-co-moto-3d](https://github.com/xgranata/pho-co-moto-3d)

![Menu Phố Cổ Moto](images/step-08-menu.png)

![Một đoạn phố khi đang chơi](images/step-08-play.png)

GIF ngắn nằm ở [images/gameplay.gif](images/gameplay.gif). Video 20 giây nằm ở [images/cach-choi.mp4](images/cach-choi.mp4).

## Bạn sẽ làm ra cái gì

Một cuộc đua khoảng hai đến ba phút:

- Phố hẹp, nhà ống, đèn lồng, hàng quán, xe máy đỗ và xe máy chạy chậm.
- 18 vòng vàng. Mỗi vòng nằm ngay sau một khúc cua, nên muốn lấy vòng thì phải rẽ.
- Mũi tên vàng trên mặt đường và mũi tên trên HUD chỉ hướng.
- Đồng hồ 200 giây, điểm, số lần va chạm.
- Máy tính: WASD hoặc phím mũi tên. Điện thoại: Trái, Phải, Phanh, Ga.

Mở local:

```bash
python3 -m http.server 8765
```

Rồi vào `http://127.0.0.1:8765`. Đừng mở file `index.html` trực tiếp, vì trình duyệt chặn module khi chạy từ `file://`.

## Công cụ

- Một agent biết đọc ảnh chụp và tự mở game. Ở đây là Grok, không phải Claude Opus như bài gốc. Bộ prompt vẫn là bộ đó.
- Three.js r170, để trong `vendor/three.module.js`. Không gọi CDN lúc chạy.
- Python để mở server tĩnh.
- Trình duyệt để chụp màn hình và cho agent tự lái thử.

Bài gốc gồm 8 ảnh, mỗi ảnh một prompt. Tôi tải 8 ảnh đó và chép nguyên văn phần tiếng Anh vào thư mục [`prompts/`](../prompts/). Phần dùng cho game này chỉ thay ý tưởng, giữ câu lệnh. Nếu bạn làm game khác, giữ nguyên câu gốc và thay `[your idea]`.

## Bước 1. Bản chơi được

Thời gian: khoảng 10 phút, từ lúc tạo repo đến commit.

Prompt, bản dùng cho game này:

```text
Make a simple 3D game about a motorbike race through Hanoi's Old Quarter (phố cổ Hà Nội).
Use grey boxes for now. I want to start
it, play it and reach the end. Make the
decisions yourself and tell me how to open it.
```

Rồi gửi tiếp:

```text
Now play it from start to end and fix
everything that stops me from winning.
```

Bản tiếng Việt và nguyên văn trang 01 nằm trong [prompts/01-first-version.md](../prompts/01-first-version.md).

Cái ra được: một phố thẳng, nhà hộp xám, vài khối làm chướng ngại, một cổng đỏ. Giữ ga thì về đích trong khoảng 2 giây.

![Menu bước 1](images/step-01-menu.png)

![Phố xám bước 1](images/step-01-play.png)

![Về đích bước 1](images/step-01-finish.png)

Lỗi gặp phải: bản đầu quá ngắn để gọi là một cuộc đua. Prompt bảo phải về đích được, nên agent làm một đường thẳng cho chắc. Đúng yêu cầu, nhưng chưa vui.

Cách xử lý: chưa kéo dài ở bước này. Bước 1 chỉ cần mở được, lái được, về đích được. Việc kéo dài để sang bước chơi thử.

Ghi chú thật: "khoảng 3 phút" trong bài gốc là thời gian ra bản đầu, không phải thời gian có một game đáng chơi. Ở đây bản xám ra nhanh. Phần còn lại mới tốn thời gian.

## Bước 2. Gửi một tấm ảnh

Thời gian: khoảng 2 phút.

```text
Here is a photo of Hanoi's Old Quarter, the look I want. Tell me
what you see: colors, light, shapes and size.
Then change my 3D game to look like this
photo. Show both pictures next to each other.
```

Rồi gửi tiếp:

```text
Compare them again. Name three things
that still look different and fix them.
```

[prompts/02-send-a-photo.md](../prompts/02-send-a-photo.md)

Cái ra được: tường vàng và xám, cửa đỏ, đèn lồng, sương, mặt đường tối hơn. Vẫn là một phố thẳng và một cổng.

![Sau khi gửi ảnh phố cổ](images/step-02-play.png)

Lỗi gặp phải: ảnh tham chiếu không biến phố thẳng thành phố cổ. Nhà vẫn là tấm phẳng. Người lái vẫn là một khối. So với ảnh thật thì còn khác nhiều: không có chiều sâu mặt tiền, không có cửa chớp, ánh sáng vẫn đều.

Cách xử lý: prompt thứ hai bắt nêu ba điểm còn khác và sửa. Agent sửa màu và vài khối. Nó không tự dựng lại cả con phố.

Ghi chú thật: gửi ảnh có ích khi bạn đã có một cảnh để sửa. Nó không thay được bước nhìn ảnh chụp rồi sửa từng thứ xấu.

## Bước 3. Nhìn ảnh rồi sửa, năm lần

Thời gian: khoảng 2 phút cho commit này. Các vòng nhìn ảnh nằm trong cùng một bước.

```text
Take screenshots of my Hanoi Old Quarter motorbike game and look at
them up close. Find the ugliest thing and fix
it. Then take new screenshots and look again.
Do this five times. Show me before and after.
```

Rồi gửi tiếp:

```text
What still looks fake? Remove the worst
part and build it again from zero.
```

[prompts/03-look-and-fix.md](../prompts/03-look-and-fix.md)

Cái ra được: cửa chớp có nan, khung cửa sổ, đèn lồng có dây và tua, xe máy có bánh và tay lái, người lái có mũ. Sương ấm hơn.

![Trước năm vòng sửa](images/step-03-before.png)

![Sau năm vòng sửa](images/step-03-after.png)

![Trước và sau](images/step-03-before-after.png)

Lỗi gặp phải: năm vòng sửa làm mặt tiền đỡ giả, nhưng cuộc đua vẫn chỉ có một cổng. Đồng hồ vẫn đếm lên từ 0. Nhìn ảnh không sửa luật chơi.

Cách xử lý: giữ bước này cho hình. Luật chơi để bước 4, vì prompt bước 4 mới bảo chơi như người thật.

Ghi chú thật: câu "làm năm lần" có tác dụng. Một lần nhìn ảnh thì agent sửa thứ dễ thấy nhất rồi dừng. Năm lần thì nó chịu đụng tới đèn lồng và bánh xe. Câu "dựng lại từ đầu" thì mạnh hơn: nó bỏ khối xe cũ và dựng lại.

## Bước 4. Tự chơi và tự phá

Thời gian: khoảng 10 phút.

```text
Play my Hanoi Old Quarter motorbike game like a real player. Start it,
steer, brake, use the touch buttons and try to
win. Then try to break it. Write down every
problem, fix it and play again from the start.
```

Rồi gửi tiếp:

```text
Play it once more as a new player. Tell
me where it gets boring or too hard.
```

[prompts/04-play-it.md](../prompts/04-play-it.md)

Cái ra được: đường đua có cua, 11 trạm, đồng hồ đếm ngược, nút cảm ứng trên màn hình hẹp. Xe trượt dọc tường thay vì dính cứng.

![Đang chạy sau bước 4](images/step-04-ride.png)

![Nút cảm ứng](images/step-04-mobile.png)

Lỗi gặp phải: ảnh lưu lại của bước này vẫn cho thấy hai lỗi nặng. Một lần về đích sau 0,1 giây, camera nằm trong tường. Một lần về đích xong thì phố biến mất, chỉ còn cổng đỏ trên nền trống.

![Ảnh lỗi: về đích sau 0,1 giây](images/step-04-finish.png)

![Ảnh lỗi: phố biến mất lúc về đích](images/step-04-play.png)

Cách xử lý: các bước sau kéo camera ra khỏi nhà, kéo dài đường sau vạch đích, và chụp lại. Hai ảnh lỗi được giữ nguyên để thấy bước chơi thử đã bắt được gì.

Ghi chú thật: đây là bước đáng giá nhất. Prompt "chơi như người thật, rồi thử phá" tìm ra lỗi mà prompt làm đẹp không thấy. Lần chơi như người mới cũng đúng: một phố lặp lại thì chán, và cua mà không thấy đường rẽ thì khó.

## Bước 5. Bốn chữ

Thời gian: khoảng 1 phút.

```text
Make the Hanoi Old Quarter motorbike game look better.
Keep the race, the checkpoints and the controls.
Make visuals look better.
```

Rồi gửi tiếp:

```text
Good. Now do the same for the
sky, the ground and the light.
```

[prompts/05-four-words.md](../prompts/05-four-words.md)

Trang gốc lấy câu Anthropic đã thử: thêm "Make visuals look better." Ví dụ trên trang là ngôi nhà trong tuyết. Game này giữ bốn chữ đó, gắn vào phố cổ.

![Sau bước bốn chữ](images/step-05-play.png)

Cái ra được: trời chuyển màu, nắng ấm hơn, mặt đường có gạch, bóng đổ rõ hơn.

Lỗi gặp phải: bốn chữ làm đẹp ánh sáng, không làm phố bớt lặp. Nhà hai bên vẫn cùng một kiểu. Người lái vẫn đội mũ trắng, áo tối.

Cách xử lý: không nhồi thêm chi tiết ở bước này. Prompt bảo làm đẹp, rồi làm tiếp trời, đất và ánh sáng. Đúng ba thứ đó thì dừng.

Ghi chú thật: câu ngắn có tác dụng khi cảnh đã đứng được. Dùng nó ở bước 1 thì vẫn ra hộp xám đẹp hơn một chút, chưa ra phố cổ.

## Bước 6. Một người chấm mới

Thời gian: khoảng 3 phút.

```text
Start a new subagent that did not work on
this Hanoi Old Quarter motorbike game. Show it the screenshots and ask it
to judge them like a very picky game artist.
Then fix the three worst things it finds.
```

Rồi gửi tiếp:

```text
Ask another new subagent the same thing.
Did the three worst things get better?
```

[prompts/06-a-new-claude.md](../prompts/06-a-new-claude.md)

Cái ra được: mặt tiền nhiều màu hơn, nhà cao thấp khác nhau, người lái có áo xanh và mũ đỏ. Sương lùi xa hơn nên thấy hết phố.

![Sau vòng chấm mới](images/step-06-play.png)

![Khúc cua ở bước 6](images/step-06-corner.png)

Lỗi gặp phải: người chấm mới bắt được màu nhà và người lái. Khúc cua vẫn nhìn như đường cụt. Ảnh góc cua của bước này cho thấy vòng đích nằm cuối phố, phía trước là nền trống. Người chơi mới không biết phải rẽ.

Cách xử lý: chưa sửa khúc cua ở bước 6. Lỗi đó còn lại đến bước 8, khi xem như người mới.

Ghi chú thật: bảo một agent mới chấm thì khác với bảo chính agent vừa làm tự chấm. Nó khó tính hơn với màu và dáng người. Nó vẫn có thể bỏ qua lỗi luật chơi nếu ảnh không cho thấy lúc đang cua.

## Bước 7. Làm tiếp trong lúc mình ngủ

Thời gian: khoảng 24 phút.

```text
Work on this Hanoi Old Quarter motorbike game while I sleep. Make
the decisions yourself. Look at it, fix the
worst thing and look again. Stop after two
big rounds. Then tell me what is still weak.
```

Rồi gửi tiếp:

```text
Show me the weak spots in pictures.
Fix the first one and then stop.
```

[prompts/07-night-work.md](../prompts/07-night-work.md)

Cái ra được, sau hai vòng: tiếng máy xe, tiếng va chạm, xe máy đỗ sát lề, hàng quán, biển phố, xe máy chạy chậm trên làn.

![Sau hai vòng làm đêm](images/step-07-play.png)

Điểm yếu được chụp lại:

![Phố còn trống](images/step-07-weak-street.png)

![Hàng quán còn sơ](images/step-07-weak-stall.png)

Lỗi gặp phải: "làm trong lúc tôi ngủ" không có nghĩa là sáng ra game đã xong. Hai vòng thêm được sự sống trên phố. Chỗ yếu còn lại vẫn là khúc cua khó đọc, và nhà hai bên vẫn là hộp.

Cách xử lý: prompt thứ hai bắt chụp điểm yếu, sửa điểm đầu tiên, rồi dừng. Agent sửa phần phố trống bằng xe và hàng quán, rồi dừng đúng như prompt. Nó không được phép làm tiếp sang bước đóng gói.

Ghi chú thật: giới hạn "hai vòng" là phần quan trọng. Không có câu đó thì agent cứ sửa mãi và không nói chỗ nào còn yếu. Có câu đó thì bạn nhận được một danh sách ngắn, kèm ảnh.

## Bước 8. Video ngắn, rồi cắt chỗ khó hiểu

Thời gian: bước dài nhất. Phần lớn thời gian là tự chơi lại, xem khúc cua, rồi viết hướng dẫn này.

Prompt gốc trên trang 08 không phải "viết README". Prompt gốc là làm một video ngắn:

```text
Make a 20-second video that explains how to play Phố Cổ Moto.
The viewer knows nothing about it and
watches only once. Use two ideas and easy words.
Show me test pictures before the final video.
```

Rồi gửi tiếp:

```text
Watch it like a new viewer. Cut
everything that is hard to understand.
```

[prompts/08-short-video.md](../prompts/08-short-video.md)

Hai ý trong video:

1. Lái qua vòng vàng.
2. Thấy mũi tên thì phanh và cua.

Ảnh thử, chụp trước khi dựng video:

![Ảnh thử: menu](images/step-08-test-menu.png)

![Ảnh thử: phố](images/step-08-test-street.png)

![Ảnh thử: vòng vàng](images/step-08-test-gate.png)

![Ảnh thử: sau khi cua](images/step-08-test-turn.png)

Lỗi gặp phải: khi xem như người mới, khúc cua đầu tiên khó hiểu. Phố chạy thẳng tới vòng vàng rồi hết. Đường rẽ bị nhà che, và mặt đường còn kéo dài quá góc nên nhìn như ngã tư cụt. Người chơi mới dễ đi thẳng rồi rơi khỏi đường.

Lần chơi lại sau đó lộ thêm hai lỗi. Xe đỗ và hàng quán nằm sát giữa phố, nên chỉ cần ra cua hơi rộng là xe bị dính vào lề, đồng hồ vẫn chạy mà xe gần như đứng. Khi xe quay mặt vào tường, camera cũng nhìn vào mặt nhà, không còn thấy phố.

Cách xử lý:

- Mở miệng cua, bỏ nhà sát góc.
- Cắt đoạn đường thừa phía bên kia góc.
- Vẽ mũi tên vàng trên mặt đường trước mỗi cua.
- Đặt vòng vàng vào phố kế tiếp, cách góc 7 mét. Muốn lấy vòng thì phải rẽ.
- Camera nhìn về phía vòng khi đã gần cua, nhưng vẫn giữ xe trong khung.
- Đưa xe đỗ và hàng quán ra sát lề, chừa lối giữa phố.
- Nếu xe bị chặn, kéo nhẹ về tim đường hoặc về phía vòng kế tiếp.
- Khi xe lệch hướng phố quá nhiều, camera bám theo phố và nhìn về vòng, thay vì nhìn theo mũi xe.

![Khúc cua sau khi sửa](images/step-08-corner.png)

![Gần vạch đích](images/step-08-finish-approach.png)

![Về đích](images/step-08-finish.png)

![Chơi trên màn hình điện thoại](images/step-08-mobile.png)

Phần README, hướng dẫn và GitHub Pages không nằm trong prompt 08. Đó là việc giao thêm để đóng gói. Làm sau khi video đã cắt xong chỗ khó hiểu.

Ghi chú thật: câu "xem như người mới" bắt được lỗi mà bảy bước trước để lại. Video ngắn cũng vậy. Nếu không giải thích được trong hai ý, thường là vì game đang bắt người chơi đoán. Video trong repo dài 20 giây, chỉ có hai dòng chữ. Nó không có tiếng. Ảnh lấy từ bản tự lái, khoảng 3 khung hình mỗi giây, nên chuyển động hơi giật.

## Kết quả

Một ván đầy đủ đi hết 18 vòng. Bản tự lái về đích sau 107,9 giây, 0 lần va chạm, điểm 4470. Người chơi thật sẽ va nhiều hơn, vì phố hẹp và có xe đỗ. Lần chơi lại sau khi sửa camera vẫn qua được hai cua đầu mà không bị dính lề.

Game vẫn là hình khối low-poly. Nhà chưa giống ảnh phố cổ thật. Xe máy chưa có hoạt ảnh bánh. Tiếng máy là một dao động đơn giản. Đổi lại, trang chạy không cần cài gì, và mở được trên điện thoại.

Bản chơi được: [https://xgranata.github.io/pho-co-moto-3d/](https://xgranata.github.io/pho-co-moto-3d/)

Repo: [https://github.com/xgranata/pho-co-moto-3d](https://github.com/xgranata/pho-co-moto-3d)

## Mẹo nếu bạn làm lại

- Giữ nguyên câu prompt. Chỉ thay ý tưởng game. Câu ngắn đang làm việc của nó.
- Mỗi bước một commit. Khi bước sau làm hỏng, bạn còn ảnh và code của bước trước.
- Đừng tin ảnh menu. Hãy bảo agent chơi hết ván, rồi chụp lúc cua và lúc về đích.
- Bước 4 và bước 8 mới là chỗ tìm ra lỗi. Bước làm đẹp không thay được hai bước đó.
- Nếu gửi ảnh mẫu, hãy nói rõ cái gì trong ảnh phải giữ: màu, chiều cao nhà, hay cách phố rẽ.
- Giới hạn số vòng, như "năm lần" hay "hai vòng". Không có giới hạn thì agent không biết lúc nào phải dừng và báo chỗ còn yếu.
- Trang tĩnh thì dùng đường dẫn tương đối: `./js/main.js`, `./vendor/three.module.js`. GitHub Pages sẽ không gãy khi repo nằm trong thư mục con.
- Ảnh bước 1 trong repo này từng bị các bước sau ghi đè. Ảnh hiện tại đã lấy lại từ commit bước 1. Khi làm tutorial, đừng chụp đè lên ảnh bước cũ.
