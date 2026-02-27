// Hàm tính giá trị skip để thực hiện phân trang
export const pagingSkipValue = (page, itemsPerPage) => {
  // Lưu ý: Nếu page hoặc itemsPerPage không hợp lệ (lớn hơn 0), trả về 0
  if (!page || !itemsPerPage) return 0
  if (page <= 0 || itemsPerPage <= 0) return 0

  /*
   * Giải thích cách tính giá trị skip:
   * - Ví dụ: Với mỗi page hiển thị 12 sản phẩm (itemsPerPage = 12)
   * - Case 01: User dùng page 1 (page = 1) thì sẽ lấy 1 - 1 = 0 sau đó nhân với 12 thì = 0, lúc này giá trị skip là 0, nghĩa là skip 0 bản ghi của 1 page trước đó
   * - Case 02: User dùng page 2 (page = 2) thì sẽ lấy 2 - 1 = 1 sau đó nhân với 12 thì = 12, lúc này giá trị skip là 12, nghĩa là skip 12 bản ghi của 1 page trước đó
   * - Case 03: User dùng page 5 (page = 5) thì sẽ lấy 5 - 1 = 4 sau đó nhân với 12 thì = 48, lúc này giá trị skip là 48, nghĩa là skip 48 bản ghi của 4 page trước đó
   * - ... và cứ tiếp tục với mỗi page khác
   */

  // Trả về giá trị skip bằng (page - 1) * itemsPerPage
  return (page - 1) * itemsPerPage
}