import axios from 'axios'
import { toast } from 'react-toastify'
import { interceptorLoadingElements } from '~/utils/formaters'
import { refreshTokenAPI } from '~/apis'
import { logoutUserAPI } from '~/redux/user/userSlice'

/**
 * Không thể import { store } from '~/redux/store' theo cách thông thường ở đây
 * ✳ Giải pháp: Inject store: là kỹ thuật khi cần sử dụng biến redux store ở các file ngoài phạm vi component như file authorizeAxios hiện tại
 * ✳ Hiểu đơn giản: khi ứng dụng bắt đầu chạy lên, code sẽ chạy vào main.jsx đầu tiên, từ bên đó chúng ta gọi hàm injectStore ngay lập tức để gán biến mainStore vào biến axiosReduxStore cục bộ trong file này.
 * ✳ https://redux.js.org/faq/code-structure#how-can-i-use-the-redux-store-in-non-component-files
 */
let axiosReduxStore
export const injectStore = mainStore => {
  axiosReduxStore = mainStore
}

// Khởi tạo một đối tượng axios (authorizedAxiosInstance) để custom và cấu hình chung cho dự án
let authorizedAxiosInstance = axios.create()
// thời gian chờ tối đa một reques để 10 phút
authorizedAxiosInstance.defaults.timeout = 1000 * 60 * 10
// withCredentials : Sẽ cho phép Axios tự động gửi cookie trong mỗi requet lên BE (phục vụ việc lưu JWT tokens (refresh & access) vào
// trong httpOnly Cookie của trình duyệt )
authorizedAxiosInstance.defaults.withCredentials = true

// Cấu hình interceptor
// Interceptor request: can thiệp vào giữa các request api
authorizedAxiosInstance.interceptors.request.use((config) => {
  // Kỹ thuật chặn spam click
  interceptorLoadingElements(true)
  return config
}, (error) => {
  // Do something with request error
  return Promise.reject(error)
})

// Khởi tạo promise cho việc gọi api refresh-token
// Mục đích tạo promise này để khi nào gọi api-refresh token xong xuôi thì mới retry lại nhiều api bị lỗi trước đó
let refreshTokenPromise = null


// Interceptor response: can thiệp vào giữa các response api
authorizedAxiosInstance.interceptors.response.use((response) => {
  // Kỹ thuật chặn spam click
  interceptorLoadingElements(false)

  return response
}, (error) => {
  // Any status codes that falls outside the range of 2xx cause this function to trigger
  // Do something with response error

  // Kỹ thuật chặn spam click
  interceptorLoadingElements(false)

  // Xử lý refreshToken tự động
  // trường hợp 1: Nếu nhận mã 401(unauthorized) từ BE thì gọi api đăng xuất luôn
  if (error.response?.status === 401) {
    axiosReduxStore.dispatch(logoutUserAPI(false))
  }

  // trường hợp 2: Nếu nhận mã 410 từ BE(token hết hạn), thì gọi api refreshToken để làm mới lại accessToken
  // Đầu tiên lấy được các request api đang bị lỗi thông qua error.config
  const originalRequests = error.config
  if (error.response?.status === 410 && !originalRequests._retry) {
    //
    originalRequests._retry = true

    // Kiểm tra xem nếu chưa có refreshTokenPromise thì thực hiện gán việc gọi api refresh-token đồng thời gán
    // vào cho cái token promise
    if (!refreshTokenPromise) {
      refreshTokenPromise = refreshTokenAPI()
        .then(data => {
          // đồng thời accessToken đã nằm trong httpOnly cookie (Xử lý bên BE)
          return data?.accessToken
        })
        .catch((_error) => {
          // Nếu nhận bất cứ lỗi nào từ api refresh token thì logout luôn
          axiosReduxStore.dispatch(logoutUserAPI(false))
          return Promise.reject(_error)
        })
        .finally(() => {
          // Api thành công hay lỗi thì vẫn gán refreshTokenPromise về null như ban đầu
          refreshTokenPromise = null
        })
    }

    // cần return trường hợp refreshTokenPromise chạy thành công và xử lý thêm

    // eslint-disable-next-line no-unused-vars
    return refreshTokenPromise.then(accessToken => {
      //b1: nếu cần lưu accessToken vào localStorage hay đâu đó thì xử lý thêm ở đây

      // return lại axios instance kết hợp với originalRequest để gọi lại những api ban đầu bị lỗi
      return authorizedAxiosInstance(originalRequests)
    })
  }
  // Xử lý tập trung phần hiển thị thông báo lỗi trả về từ mọi api ở đây

  // Mọi mã api trả về nằm ngoài 200-299 sẽ rơi vào đây để xử lý
  let errorMessage = error?.message
  if (error.response?.data?.message) {
    errorMessage = error.response?.data?.message
  }
  // Dùng toastify để hiển thị bất kể mọi mã lỗi trên màn hình - ngoại trừ mã 410 -GONE phục vụ việc tự động refresh lại token
  if (error.response?.status !== 410) {
    toast.error(errorMessage)
  }
  return Promise.reject(error)
})

export default authorizedAxiosInstance