# Võ Thuật AI Analytics — Phân Tích Video Võ Thuật Với LangGraph & Google Gemini

Ứng dụng web AI chuyên phân tích video võ thuật (Muay Thai, Boxing, MMA, Kickboxing, Taekwondo, Karate, Vovinam, Võ Cổ Truyền, BJJ/Vật...). Khi người dùng gửi video lên, hệ thống tự động:

1. **Phân tích đòn đánh chi tiết**: Nhận diện từng kỹ thuật theo mốc thời gian (`MM:SS`), nhóm đòn, vùng mục tiêu, kết quả (`Trúng đích`, `Bị chắn`, `Phản công`, `Khống chế`), điểm uy lực và nhận xét tư thế. Nhấn vào mốc thời gian để tua trình phát video ngay đến tình huống đó.
2. **Thống kê số liệu thi đấu (Telemetry & Charts)**: Biểu đồ cột nhóm đòn đánh, biểu đồ Radar 6 chỉ số năng lực (Tốc độ, Sức mạnh, Phòng thủ, Đa dạng, Di chuyển, Kiểm soát), biểu đồ vùng mục tiêu và nhịp độ theo thời gian.
3. **Phát hiện sơ hở & Đề xuất cách khống chế**: Chỉ ra điểm yếu lộ ra trong video và hướng dẫn từng bước thực hiện đòn khắc chế, cự ly/góc di chuyển, lưu ý rủi ro cùng bài tập luyện (Drills).
4. **Hỏi đáp HLV AI (LangGraph Coach)**: Kiến trúc `StateGraph` chuyển thể từ mẫu [`mayooear/ai-pdf-chatbot-langchain`](https://github.com/mayooear/ai-pdf-chatbot-langchain) kết hợp Google Gemini Multimodal để trao đổi trực tiếp về chiến thuật trong video.

## Kiến Trúc AI (LangGraph + Google Gemini)

- **Graph 1 — Phân tích video (`src/lib/ai/martialArtsGraph.ts`)**:
  1. `ingestVideoToGemini`: Tải video lên Gemini File API và chờ trạng thái `ACTIVE`.
  2. `observeCombatVideo`: Gemini 2.5 Flash / Pro xem toàn bộ video và xuất quan sát chiến thuật theo thời gian thực.
  3. `structureStatsAndCounters`: LangChain `ChatGoogleGenerativeAI` + Zod `MartialArtsAnalysisSchema` chuẩn hóa thành dữ liệu thống kê & chiến thuật khống chế.
- **Graph 2 — HLV AI Hỏi Đáp (`runCoachChatGraph`)**:
  1. `checkCoachRoute`: Phân loại câu hỏi chi tiết video (`video_detail`) hay chiến thuật bổ trợ (`tactical_coaching`).
  2. `generateCoachAnswer`: Trả lời dựa trên ngữ cảnh video Gemini (`fileUri`) và hồ sơ phân tích JSON.

## Cài Đặt & Chạy Local

```bash
# 1. Cài đặt thư viện
npm install

# 2. Tạo file biến môi trường từ mẫu (KHÔNG commit .env.local lên GitHub)
cp .env.example .env.local
# Mở .env.local và điền GEMINI_API_KEY của bạn

# 3. Chạy máy chủ phát triển
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.

## Bảo Mật API Key

Tệp `.env.local` đã được đưa vào `.gitignore` để đảm bảo `GEMINI_API_KEY` không bao giờ bị đẩy lên kho lưu trữ GitHub công khai.
