import { useEffect, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import PageLoadingSpinner from '~/components/Loading/PageLodingSpinner'
import { verifyUserAPI } from '~/apis'

function AccountVerification() {
  // Lấy giá trị email và token
  let [searchParams] = useSearchParams()
  const email = searchParams.get('email')
  const token = searchParams.get('token')
  // Hoặc dùng cách sau nếu lấy nhiều param
  // const { email, token} = Object.fromEntries([...searchParams])

  // Tạo state để kiểm tra trạng thái verify của tài khoản
  const [verified, setVerified] = useState(false)

  // Gọi api để verify tài khoản
  useEffect(() => {
    if (email && token) {
      verifyUserAPI({ email, token }).then(() => setVerified(true))
    }
  }, [email, token])

  // Nếu url có vấn đề, không tồn tài đủ giá trị thì chuyển sang 404 luôn
  if (!email || !token) {
    return <Navigate to="/404" />
  }

  // Nếu chưa verify xong thì hiện loading
  if (!verified) {
    return <PageLoadingSpinner caption="Verifying your account..." />
  }

  // Nếu không có vấn đề gì và verify thành công thì chuyển về trang login với giá trị verifiedEmail

  return (
    <Navigate to={`/login?verifiedEmail=${email}`} />
  )
}

export default AccountVerification