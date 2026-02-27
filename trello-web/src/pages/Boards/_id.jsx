import { useEffect } from 'react'
import Container from '@mui/material/Container'
import AppBar from '~/components/AppBar/AppBar.jsx'
import BoardBar from './BoardBar/BoardBar'
import BoardContent from './BoardContent/BoardContent'
import {
  updateBoardDetailAPI,
  updateColumnDetailAPI,
  moveCardToDifferentColumnAPI
} from '~/apis'
import { cloneDeep } from 'lodash'
import { fetchBoardDetailAPI, updateCurrentActiceBoard, selectCurrentActiveBoard } from '~/redux/activeBoard/activeBoardSlice'
import { useDispatch, useSelector } from 'react-redux'
import { useParams } from 'react-router-dom'
import PageLoadingSpinner from '~/components/Loading/PageLodingSpinner'
import ActiveCard from '~/components/Modal/ActiveCard/ActiveCard'

function Board() {
  const dispatch = useDispatch()
  //const [board, setBoard] = useState(null)
  // Không dùng state của component nữa mà chuyển qua dùng sate của redux
  const board = useSelector(selectCurrentActiveBoard)

  const { boardId } = useParams()

  useEffect(() => {
    dispatch(fetchBoardDetailAPI(boardId))

    // Gọi không dùng redux(không ngon)
    // fetchBoardDetailAPI(boardId).then(board => {
    //   board.columns = mapOrder(board.columns, board.columnOrderIds, '_id')
    //   // Xử lý thêm placeHolderCard khi có column không chứa card
    //   board.columns.forEach(column => {
    //     if (isEmpty(column.cards)) {
    //       column.cards = [generatePlaceholderCard(column)]
    //       column.cardOrderIds = [generatePlaceholderCard(column)._id]
    //     } else {
    //       column.cards = mapOrder(column.cards, column.cardOrderIds, '_id')
    //     }
    //   })
    //   setBoard(board)
    // })
  }, [dispatch, boardId])

  // Gọi api khi kéo thả column
  const moveColumns = (dndOrderedColumns) => {
    // Update lại cho chuẩn dữ liệu state board
    const dndOrderedColumnsIds = dndOrderedColumns.map(c => c._id)
    // Đoạn này có thể dùng shallow copy bởi vì nó không dùng push mà gán lại trực tiếp giá trị mới vào mảng cũ
    const newBoard = { ...board }
    newBoard.columns = dndOrderedColumns
    newBoard.columnOrderIds = dndOrderedColumnsIds
    //setBoard(newBoard)
    dispatch(updateCurrentActiceBoard(newBoard))
    //gọi api
    updateBoardDetailAPI(newBoard._id, { columnOrderIds: newBoard.columnOrderIds })
  }

  // Xử lý khi di chuyển card trong cùng column chỉ cần gọi api cập nhật cardOrderIds trong column chứa nó
  const moveCardInTheSameColumn = (dndOrderedCards, dndOrderedCardIds, columnId) => {
    // Set state board
    const newBoard = cloneDeep(board)
    const columnToUpdate = newBoard.columns.find(column => column._id === columnId)
    if (columnToUpdate) {
      columnToUpdate.cards = dndOrderedCards
      columnToUpdate.cardOrderIds = dndOrderedCardIds
    }
    //setBoard(newBoard)
    dispatch(updateCurrentActiceBoard(newBoard))
    // gọi api
    updateColumnDetailAPI(columnId, { cardOrderIds: dndOrderedCardIds })
  }
  // Di chuyển card sang column khác
  // b1: Xóa _id của card ra khỏi column chứa nó, cập nhật cardOrderIds của column
  // b2: thêm _id của card di chuyển vào column mới, cập nhật cardOrderIds của column mới
  // b3: cập nhật lại trường columnId của card đã kéo thành _id column mới
  const moveCardToDifferentColumn = (currentCardId, prevColumnId, nextColumnId, dndOrderedColumns) => {
    const dndOrderedColumnsIds = dndOrderedColumns.map(c => c._id)
    const newBoard = { ...board }
    newBoard.columns = dndOrderedColumns
    newBoard.columnOrderIds = dndOrderedColumnsIds
    //setBoard(newBoard)
    dispatch(updateCurrentActiceBoard(newBoard))
    // gọi api
    let prevCardOrderIds = dndOrderedColumns.find(c => c._id === prevColumnId)?.cardOrderIds
    // Xử lý vấn đề khi kéo card cuối cùng ra khỏi column, column rỗng sẽ tạo placeholder card và gửi prevCardOrderIds chứa phần tử
    // không phải ObjectId gây ra lỗi, cần xóa nó trước khi đưa lên BE
    if (prevCardOrderIds[0].includes('placeholder-card')) prevCardOrderIds = []
    moveCardToDifferentColumnAPI({
      currentCardId,
      prevColumnId,
      prevCardOrderIds,
      nextColumnId,
      nextCardOrderIds: dndOrderedColumns.find(c => c._id === nextColumnId)?.cardOrderIds
    })
  }

  if (!board) {
    return (<PageLoadingSpinner caption="Loading Board..." />)
  }
  return (
    <Container disableGutters maxWidth={false} sx={{ height: '100vh' }}>
      {/* Modal Active card, check mở đóng theo điều kiện có tồn tại  data activeCard lưu trong Redux hay không thì mới render. Mỗi thời 
      điểm chỉ tồn tại một active card */}
      <ActiveCard />
      <AppBar />
      <BoardBar board={board} />
      <BoardContent
        board={board}
        // 3 cái này giữ lại để code phần boardContent tập trung xử lý kéo thả, tránh code khó đọc, phức tạp
        moveColumns={moveColumns}
        moveCardInTheSameColumn={moveCardInTheSameColumn}
        moveCardToDifferentColumn={moveCardToDifferentColumn}
      />
    </Container>
  )
}

export default Board