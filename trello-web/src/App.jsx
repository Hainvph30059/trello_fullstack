import { Routes, Route, Navigate, Outlet } from 'react-router-dom'

import Board from '~/pages/Boards/_id'
import NotFound from '~/pages/404/NotFound'
import Auth from '~/pages/Auth/Auth'
import AccountVerification from '~/pages/Auth/AccountVerification'
import { useSelector } from 'react-redux'
import { selectCurrentUser } from '~/redux/user/userSlice'
import Settings from '~/pages/Settings/Settings'
import Boards from '~/pages/Boards'

const ProtectedRoute = ({ user }) => {
  if (!user) return <Navigate to='/login' replace={true} />
  return <Outlet />
}

function App() {
  const currentUser = useSelector(selectCurrentUser)
  return (
    <Routes>
      {/* Redirect Route */}
      <Route path='/' element={
        //Ở đây cần replace giá trị true để nó thay thế route /, có thể hiểu là route / sẽ không còn nằm trong history của Browser
        // Thực hành dễ hiểu hơn bằng cách nhấn go home từ trang 404 xong thử quay lại bằng nút back của trình duyệt giữa trường hợp
        // có replace và không có
        <Navigate to='/boards' replace={true} />
      } />

      {/* Board details */}
      {/* ProtectedRoute trong đoạn này là chỉ những route chỉ truy cập được sau khi đã login */}
      <Route element={<ProtectedRoute user={currentUser} />}>
        {/* <Oulet /> của react-route-dom sẽ chạy vào các route con trong ProtectedRoute*/}
        <Route path='/boards/:boardId' element={<Board />} />
        <Route path='/boards' element={<Boards />} />
        {/* User */}
        <Route path='/settings/account' element={<Settings />} />
        <Route path='/settings/security' element={<Settings />} />
      </Route>

      {/* Authentication */}
      <Route path='/login' element={<Auth />} />
      <Route path='/register' element={<Auth />} />
      <Route path='/account/verification' element={<AccountVerification />} />

      {/* 404 NotFound page */}
      <Route path='*' element={<NotFound />} />
    </Routes>
  )
}

export default App
