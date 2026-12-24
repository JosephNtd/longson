// Lỗi có câu giải thích cho người dùng. code để trang quản trị biết phải làm gì tiếp.
export class AdminError extends Error {
  constructor(status, code, message, extra) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

// Có ai đó vừa đẩy lên nhánh giữa lúc mình đang tạo commit: đọc lại rồi thử lần nữa.
export class BranchMoved extends Error {}
