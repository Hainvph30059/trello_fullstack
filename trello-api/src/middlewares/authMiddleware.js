import { StatusCodes } from 'http-status-codes'
import { env } from '~/config/environment'
import ApiError from '~/utils/ApiError'
import { JwtProvider } from '~/providers/JwtProvider'

// Middleware này đảm nhận việc: Xác thực Jwt accessToken nhận được từ phía FE có hợp lệ hay không
const isAuthorized = async (req, res, next) => {
  // Lấy accessToken nằm trong request cookie phía client - withCredentials trong file authorizeAxios
  const clienAccessToken = req.cookies?.accessToken

  // Nếu clienAccessToken không tồn tại(như chưa đăng nhập) trả về lỗi
  if (!clienAccessToken) {
    next(new ApiError(StatusCodes.UNAUTHORIZED, 'Unauthorized! (token not found)'))
    return
  }

  //
  try {
    //b1: Thực hiện giải mã token xem có hợp lệ không
    const accessTokenDecoded = await JwtProvider.verifyToken(clienAccessToken, env.ACCESS_TOKEN_SECRET_SIGNATURE)

    //b2: Nếu token hợp lệ thì phải lưu thông tin giải mã được vào req.jwtDecoded, để xử dụng cho các tầng xử lý ở phía sau
    req.jwtDecoded = accessTokenDecoded
    
    //b3: Cho phép response đi tiếp
    next()
  } catch (error) {
    // nếu accessToken bị hết hạn thì trả về mã lỗi 410 - GONE cho phia BE biết để gọi api refreshToken
    if (error?.message?.includes('jwt expired')) {
      next(new ApiError(StatusCodes.GONE, 'Need to refresh token'))
      return
    }
    // Nếu accessToken không hợp lệ ngoài lý do hết hạn thì trả về mã 401 cho phía FE gọi api sign_out
    next(new ApiError(StatusCodes.UNAUTHORIZED, 'Unauthorized!'))
  }
}

export const authMiddleware = { isAuthorized }