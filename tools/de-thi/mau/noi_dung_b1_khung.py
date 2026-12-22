"""Khung nội dung một bộ đề B1 cho tao_b1.py. Chép thành /tmp/b1/d1.py … d5.py rồi thay chữ trong ngoặc nhọn bằng bài tự viết.

Luật chung (bộ dựng kiểm hết):
- Không ghi số câu: bộ dựng tự đánh số (Lesen 1 đến 30, Hören 1 đến 30).
- "ev" là câu chứng minh: chép nguyên văn một đoạn liền của bài (tối đa 300 ký tự, nằm trọn trong MỘT đoạn hay MỘT lượt lời).
  Câu đáp án sai (Falsch, Nein) cũng cần "ev": chỗ trong bài cho thấy điều ngược lại.
- Một đoạn bài đọc tối đa 2000 ký tự; một lượt lời tối đa 400 ký tự (dài hơn thì cùng người nói thêm một lượt).
- Câu hỏi không trùng chữ với bất kỳ câu nào của cả năm bộ.
- Phần đúng/sai: số câu đúng từ một phần ba tới hai phần ba.
- Mọi chữ tự viết; không lấy câu, bài, tên riêng của đề có bản quyền (docs/lo-trinh-de-thi.md mục 5).
"""
DE = {
    'so': 1,

    # Lesen, Teil 1: blog hay e-mail riêng, 280 đến 320 từ, 6 câu đúng/sai
    'l1': {'tieu_de': '<tiêu đề bài>', 'doan': ['<đoạn 1>', '<đoạn 2>', '<đoạn 3>'],
           'cau': [('<câu khẳng định>', True, '<ev>'), ('<câu khẳng định>', False, '<ev>')]},  # đủ 6

    # Lesen, Teil 2: hai bài báo, mỗi bài 170 đến 200 từ, mỗi bài 3 câu a/b/c (câu đầu hỏi ý chính)
    'l2': {'bai': [('<tiêu đề 1>', ['<đoạn>', '<đoạn>'], [('<câu hỏi hay câu bỏ lửng>', '<đáp án đúng>', ['<sai 1>', '<sai 2>'], '<ev>')]),  # đủ 3
                   ('<tiêu đề 2>', ['<đoạn>', '<đoạn>'], [])]},  # đủ 3

    # Lesen, Teil 3: 10 quảng cáo (30 đến 45 từ), 7 tình huống; đúng một tình huống không có quảng cáo (None); mỗi quảng cáo dùng nhiều nhất một lần
    'l3': {'anzeigen': [('<tên quảng cáo A>', '<chữ quảng cáo A>')],  # đủ 10, theo thứ tự A đến J
           'cau': [('<tình huống: ai cần gì>', 'C', '<ev trong quảng cáo C>'), ('<tình huống không có quảng cáo hợp>', None, None)]},  # đủ 7

    # Lesen, Teil 4: một câu hỏi tranh luận, 7 ý kiến (40 đến 60 từ); "hoi" có {} là chỗ của tên
    'l4': {'mo': '<một hai câu giới thiệu chủ đề và câu hỏi tranh luận>', 'hoi': 'Ist {} für <điều đang tranh luận>?',
           'meinungen': [('<Tên>', '<tuổi, nơi ở; có thể để trống>', '<ý kiến>', True, '<ev>')]},  # đủ 7; True là Ja

    # Lesen, Teil 5: nội quy hay hướng dẫn, 180 đến 220 từ; đoạn bắt đầu bằng "## " là đề mục
    'l5': {'tieu_de': '<tên nội quy>', 'doan': ['## <mục>', '<đoạn>', '## <mục>', '<đoạn>'],
           'cau': [('<câu hỏi hay câu bỏ lửng>', '<đúng>', ['<sai 1>', '<sai 2>'], '<ev>')]},  # đủ 4

    # Hören, Teil 1: 5 đoạn ngắn (50 đến 70 từ: tin nhắn thoại, thông báo, radio); mỗi đoạn một câu đúng/sai và một câu a/b/c
    'h1': [{'loi': [('<người nói>', '<lời>')], 'rf': ('<câu khẳng định>', True, '<ev>'), 'mc': ('<câu hỏi>', '<đúng>', ['<sai 1>', '<sai 2>'], '<ev>')}],  # đủ 5

    # Hören, Teil 2: một người nói 250 đến 300 từ (hướng dẫn tham quan, giới thiệu); 5 câu a/b/c. "ten" đổi được, mặc định "Eine Führung"
    'h2': {'ten': '<Eine Führung durch …>', 'loi': [('<người nói>', '<lời, tối đa 400 ký tự>'), ('<người nói>', '<lời tiếp>')],
           'cau': [('<câu hỏi>', '<đúng>', ['<sai 1>', '<sai 2>'], '<ev>')]},  # đủ 5

    # Hören, Teil 3: hai người quen nói chuyện, khoảng 300 từ; 7 câu đúng/sai
    'h3': {'loi': [('<Tên A>', '<lời>'), ('<Tên B>', '<lời>')], 'cau': [('<câu khẳng định>', False, '<ev>')]},  # đủ 7

    # Hören, Teil 4: người dẫn và hai khách, khoảng 400 từ; 8 câu "ai nói ý này": ý diễn đạt lại bằng chữ khác, "ev" nằm trong lời của đúng người đó
    'h4': {'nguoi': ['<Moderatorin>', '<Herr …>', '<Frau …>'], 'loi': [('<Moderatorin>', '<lời>'), ('<Herr …>', '<lời>')],
           'cau': [('<ý diễn đạt lại>', '<Herr …>', '<ev>')]},  # đủ 8; mỗi người 1 đến 4 câu

    # Schreiben: "de" là tình huống (bộ dựng tự thêm câu dặn số từ); "y" là các ý phải viết; "mau" là bài mẫu
    's1': {'de': '<tình huống, e-mail cho người quen>', 'y': ['<ý 1>', '<ý 2>', '<ý 3>'], 'mau': '<bài mẫu khoảng 80 từ>'},
    's2': {'de': '<chủ đề trên diễn đàn và ý kiến ngắn của một người, 30 đến 40 từ>', 'y': ['Ihre Meinung', 'Begründung oder Beispiel'], 'mau': '<bài mẫu khoảng 80 từ>'},
    's3': {'de': '<tình huống, e-mail trang trọng: xin lỗi, xin đổi lịch>', 'y': ['<ý 1>', '<ý 2>'], 'mau': '<bài mẫu khoảng 40 từ>'},

    # Sprechen: p1 lên kế hoạch (4 ý), p2 trình bày (5 trang chiếu, mặc định có sẵn), p3 nhận xét bài của bạn thi (tóm tắt 60 đến 80 từ)
    'p1': {'de': '<tình huống cần lên kế hoạch>', 'y': ['<ý 1>', '<ý 2>', '<ý 3>', '<ý 4>'], 'mau': '<bài mẫu khoảng 120 từ>'},
    'p2': {'thema': '<chủ đề, một câu hỏi>', 'mau': '<bài mẫu 180 đến 220 từ>'},
    'p3': {'de': '<tóm tắt bài trình bày của bạn thi về một chủ đề khác>', 'mau': '<một nhận xét và một câu hỏi, khoảng 40 từ>'},
}
