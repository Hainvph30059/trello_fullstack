import { configureStore } from '@reduxjs/toolkit'
import { activeBoardReducer } from './activeBoard/activeBoardSlice'
import { userReducer } from './user/userSlice'
import { activeCardReducer } from './activeCard/activeCardSlice'
import { notificationsReducer } from './notifications/notificationsSlice'

/**
 * Cấu hình redux persist
 */
import { combineReducers } from 'redux' // có sẵn 'redux' bởi vì khi cài @reduxjs/toolkit là đã nằm cả trong
import storage from 'redux-persist/lib/storage'
import persistReducer from 'redux-persist/es/persistReducer'

// Cấu hình persist
const rootPersistConfig = {
  key: 'root', //key của cái persist được chỉ định, để mặc định là root
  storage: storage, // Lưu vào localStorage
  whiteList: ['user'] // Định nghĩa các slice Được phép duy trì qua mỗi lần f5 trình duyệt, ngược lại có blackList
}

// Combine các reducers trong dự án ở đây
const reducers = combineReducers({
  activeBoard: activeBoardReducer,
  user: userReducer,
  activeCard: activeCardReducer,
  notifications: notificationsReducer
})

// Thực hiện persist reducer
const persistedReducers = persistReducer(rootPersistConfig, reducers)

export const store = configureStore({
  reducer: persistedReducers,
  // fix warning error when implement redux-persist
  middleware: (getDefaultMiddleware) => getDefaultMiddleware({ serializableCheck: false })
})

