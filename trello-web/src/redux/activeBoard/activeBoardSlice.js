import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import authorizedAxiosInstance from '~/utils/authorizaAxios'
import { API_ROOT } from '~/utils/constants'
import { mapOrder } from '~/utils/sorts'
import { generatePlaceholderCard } from '~/utils/formaters'
import { isEmpty } from 'lodash'

//initialize the value of state in redux
const initialState = {
  currentActiceBoard: null
}
// Các hành động gọi api (bất đồng bộ) và cập nhật dữ liệu vào redux, dùng middleware createAsyncThunk đi kèm với extraReducer
export const fetchBoardDetailAPI = createAsyncThunk(
  'activeBoard/fetchBoardDetailAPI',
  async (boardId) => {
    const response = await authorizedAxiosInstance.get(`${API_ROOT}/v1/boards/${boardId}`)
    // axios trả về kết quả thông qua một property là data
    return response.data
  }
)

// initialize a slice in repository - redux-store
export const activeBoardSlice = createSlice({
  name: 'activeBoard',
  initialState,
  // Reducers nơi xử lý dữ liệu đồng bộ
  reducers: {
    updateCurrentActiceBoard: (state, action) => {
      // action.payload là chuẩn đặt tên nhận dữ liệu vào reducer, ở đây đang gán nó ra một biến có ý nghĩa hơn
      const board = action.payload
      // Xử lý dữ liệu nếu cần thiết...
      //
      // Update lại dữ liệu của currentActiveBoard
      state.currentActiceBoard = board
    },
    updateCardInBoard: (state, action) => {
      // update nested data
      const incommingCard = action.payload // dữ liệu bên phía gọi reducer này truyền vào
      // Tìm từ board > column > card
      const column = state.currentActiceBoard.columns.find(i => i._id === incommingCard.columnId)
      if (column) {
        const card = column.cards.find(i => i._id === incommingCard._id)
        if (card) {
          // 3 cách cập nhật
          // card.title = incommingCard.title
          // card['title'] = incommingCard['title']

          Object.keys(incommingCard).forEach(key => {
            card[key] = incommingCard[key]
          })
        }
      }
    }
  },
  // ExtraReducer: Nơi xử lý dữ liệu bất đồng bôj
  extraReducers: (builder) => {
    builder.addCase(fetchBoardDetailAPI.fulfilled, (state, action) => {
      //action.payload ở đây chính là response.dâta trả về ở trên
      let board = action.payload
      // gộp thành viên board từ 2 mảng owners, members
      board.FE_allUsers = board.owners.concat(board.members)
      board.columns = mapOrder(board.columns, board.columnOrderIds, '_id')
      // Xử lý thêm placeHolderCard khi có column không chứa card
      board.columns.forEach(column => {
        if (isEmpty(column.cards)) {
          column.cards = [generatePlaceholderCard(column)]
          column.cardOrderIds = [generatePlaceholderCard(column)._id]
        } else {
          column.cards = mapOrder(column.cards, column.cardOrderIds, '_id')
        }
      })
      // Update lại dữ liệu của currentActiveBoard
      state.currentActiceBoard = board
    })
  }
})

// Actions là nơi dành cho các component phía dưới gọi bằng dispatch() tới nó để cập nhật lai dữ liệu  thông qua reducer chạy đồng bộ
// actions được redux tạo tự động
export const { updateCurrentActiceBoard, updateCardInBoard } = activeBoardSlice.actions

// Selector: là nơi dành cho các component bên dưới gọi bằng hook useSelector() để lấy dữ liệu từ trong kho redux store ra sử dụng
export const selectCurrentActiveBoard = (state) => {
  return state.activeBoard.currentActiceBoard
}

//export default activeBoardSlice.reducer
export const activeBoardReducer = activeBoardSlice.reducer