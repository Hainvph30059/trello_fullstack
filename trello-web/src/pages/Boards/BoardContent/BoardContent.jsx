import Box from '@mui/material/Box'
import ListColumns from './ListColumns/ListColumns'
import { generatePlaceholderCard } from '~/utils/formaters'
import {
  DndContext,
  // PointerSensor,
  // MouseSensor,
  // TouchSensor,
  useSensor,
  useSensors,
  DragOverlay,
  defaultDropAnimationSideEffects,
  closestCorners,
  getFirstCollision,
  pointerWithin
  //rectIntersection,
  //closestCenter
} from '@dnd-kit/core'
import { MouseSensor, TouchSensor } from '~/customLibraries/DndKitSensors'
import { arrayMove } from '@dnd-kit/sortable'
import { useCallback, useEffect, useRef, useState } from 'react'
import { cloneDeep, isEmpty } from 'lodash'
import Column from './ListColumns/Column/Column'
import Card from './ListColumns/Column/ListCards/Card/Card'

const ACTIVE_DRAG_ITEM_TYPE = {
  COLUMN: 'ACTIVE_DRAG_ITEM_TYPE_COLUMN',
  CARD: 'ACTIVE_DRAG_ITEM_TYPE_CARD'
}

function BoardContent({ board, moveColumns, moveCardInTheSameColumn, moveCardToDifferentColumn }) {

  // Nếu dùng poiterSensor mặc định thì phải kết hợp thuộc tính CSS touch-action: 'none' ở những phần tử kéo thả - Nhưng còn bug
  // const pointerSensor = useSensor(PointerSensor, { activationConstraint: { distance: 10 } })
  // Yêu cầu chuột di chuyển 10 pixel thì mới kích hoạt event handleDragEnd fix lỗi nhấn chuột vào phần tử cũng kích hoạt event
  const mouseSensor = useSensor(MouseSensor, { activationConstraint: { distance: 10 } })

  // Nhấn giữ vào thẻ 250ms và dung sai của cảm ứng (dễ hiểu là di chuyển chênh lệch 5px) thì mới kích hoạt event
  const touchSensor = useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })

  // Sử dụng 2 loại sensor là mouse và touch để hoạt động tốt trên cả pc và moblie được trơn chu nhất không bị bug khi kéo thả
  // const sensors = useSensors(pointerSensor)
  const sensors = useSensors(mouseSensor, touchSensor)

  const [orderedColumns, setOrderedColumns] = useState([])

  // Cùng một thời điểm chỉ có một phần tử được kéo (column hoặc card)
  const [activeDragItemId, setActiveDragItemId] = useState([null])
  const [activeDragItemType, setActiveDragItemType] = useState([null])
  const [activeDragItemData, setActiveDragItemData] = useState([null])
  const [oldColumnWhenDraggingCard, setoldColumnWhenDraggingCard] = useState([null])

  // Điểm va chạm cuối cùng trước đó
  const lastOveriId = useRef(null)

  useEffect(() => {
    // columns đã được sắp xếp ở component cha cao nhất (board/_id.jsx)
    setOrderedColumns(board.columns)
  }, [board])

  //Tìm column theo cardId
  const findColumnByCardId = (cardId) => {
    // Đoạn này cần lưu ý, nên dùng c.cards thay vì c.cardOrderIds bởi vì ở bước handleDragOver sẽ làm dữ liệu cho cards hoàn chỉnh trước 
    // rồi mới tạo cardOrderIds mới
    return orderedColumns.find(column => column?.cards?.map(card => card._id)?.includes(cardId))
  }
  // Func xử lý kéo thả card giữa 2 column khác nhau
  const moveCardBetweenDifferentColumns = (
    overColumn,
    overCardId,
    active,
    over,
    activeColumn,
    activeDraggingCardId,
    activeDraggingCardData,
    triggerFrom
  ) => {
    setOrderedColumns(prevColumns => {
      // Tìm vị trị index của cardOver trong column đích (card mà activeCard sắp được thả xuống)
      const overCardIndex = overColumn?.cards?.findIndex(card => card._id === overCardId)

      //Logic tính toán cardIndex mới (trên hoặc dưới của overCard)
      let newCardIndex
      const isBelowOverItem = active.rect.current.translated &&
        active.rect.current.translated.top > over.rect.top + over.rect.height
      const modifier = isBelowOverItem ? 1 : 0
      newCardIndex = overCardIndex >= 0 ? overCardIndex + modifier : overColumn?.cards.length + 1

      // Clone mảng OrderedCoumnsState cũ ra một cái mới để xử lý data rồi return - cập nhật lại OrderedCoumnsState mới
      const nextColumns = cloneDeep(prevColumns)
      const nextActiveColumn = nextColumns.find(c => c._id === activeColumn._id)
      const nextOverColumn = nextColumns.find(c => c._id === overColumn._id)

      if (nextActiveColumn) {
        // Xóa card được kéo ở cái column active (column hiện tại) để chuyển sang column over (column mới)
        // Filter nghĩa là lọc qua tất cả và dữ lại các phần tử ngoại trừ phần tử được truyền vào( ở đây là id của card được kéo)
        nextActiveColumn.cards = nextActiveColumn.cards.filter(card => card._id !== activeDraggingCardId)

        // Thêm PlaceholderCard nếu column bị rỗng: kéo hết card đi không còn cái nào
        if (isEmpty(nextActiveColumn.cards)) {
          nextActiveColumn.cards = [generatePlaceholderCard(nextActiveColumn)]
        }

        // Cập nhật lại mảng cardOrderIds cho chuẩn dữ liệu
        nextActiveColumn.cardOrderIds = nextActiveColumn.cards.map(card => card._id)
      }

      if (nextOverColumn) {
        // Kiểm tra xem card mới đang kéo sang có tồn tại ở column over không, nếu có thì cần xóa nó trước
        nextOverColumn.cards = nextOverColumn.cards.filter(card => card._id !== activeDraggingCardId)

        //  phải cập nhật lại chuẩn dữ liệu columnId trong card sau khi kéo card giữa 2 column khác nhau
        const rebuilt_activeDraggingCardData = {
          ...activeDraggingCardData,
          columnId: nextOverColumn._id
        }
        // Tiếp theo là thêm card đang kéo vào over column theo vị trí index mới tính được
        nextOverColumn.cards = nextOverColumn.cards.toSpliced(newCardIndex, 0, rebuilt_activeDraggingCardData)

        // Xóa placeholder card đi nếu tồn tại
        nextOverColumn.cards = nextOverColumn.cards.filter(card => !card.FE_PlaceholderCard)

        // Cập nhật lại mảng cardOrderIds cho chuẩn dữ liệu
        nextOverColumn.cardOrderIds = nextOverColumn.cards.map(card => card._id)
      }
      // Chỉ xử lý gọi api khi func được gọi trong handlerDragEnd
      if (triggerFrom === 'handlerDragEnd') {
        moveCardToDifferentColumn(activeDraggingCardId, oldColumnWhenDraggingCard._id, nextOverColumn._id, nextColumns)
      }
      return nextColumns
    })
  }

  // Trigger khi bắt đầu kéo một phần tử xử lý ở đây
  const handleDragStart = (event) => {
    //console.log('handleDragStart', event)
    setActiveDragItemId(event?.active?.id)
    setActiveDragItemType(event?.active?.data?.current?.columnId ? ACTIVE_DRAG_ITEM_TYPE.CARD : ACTIVE_DRAG_ITEM_TYPE.COLUMN)
    setActiveDragItemData(event?.active?.data?.current)

    // Nếu là kéo card thì thưc hiện hành động lưu giá trị column cũ của card
    if (event?.active?.data?.current?.columnId) {
      setoldColumnWhenDraggingCard(findColumnByCardId(event?.active?.id))
    }
  }
  // Trigger trong quá trình kéo một phần tử xử lý ở đây
  const handleDragOver = (event) => {
    //console.log(event)
    // Không làm gì thêm nếu đang kéo column
    if (activeDragItemType === ACTIVE_DRAG_ITEM_TYPE.COLUMN) return

    // Còn nếu kéo card thì xử lý để kéo được card qua lại giữa các columns
    const { active, over } = event

    // Kiểm tra nếu over || active null(kéo ra ngoài không thay vào vị trí nào) thì return để tránh lỗi
    if (!active || !over) return

    // activeDraggingCard là cái card đang được kéo
    const { id: activeDraggingCardId, data: { current: activeDraggingCardData } } = active
    // overCard: là cái card đang tương tác trên hoặc dưới so với cái card được kéo ở trên
    const { id: overCardId } = over

    //Tìm 2 cái columns theo cardId
    const activeColumn = findColumnByCardId(activeDraggingCardId)
    const overColumn = findColumnByCardId(overCardId)
    if (!activeColumn || !overColumn) return

    //Xử lý tiếp nếu card được kéo từ column này sang column khác
    if (activeColumn._id !== overColumn._id) {
      moveCardBetweenDifferentColumns(
        overColumn,
        overCardId,
        active,
        over,
        activeColumn,
        activeDraggingCardId,
        activeDraggingCardData,
        'handlerDragOver'
      )
    }
  }

  // // Trigger khi kết thúc hành động kéo một phần tử => hành động thả
  const handleDragEnd = (event) => {
    //console.log('handleDragEnd', event)
    // active là phần tử được kéo thả
    // over là phần tử bị thả lên
    const { active, over } = event

    // Kiểm tra nếu over || active null(kéo ra ngoài không thay vào vị trí nào) thì return để tránh lỗi
    if (!active || !over) return

    // Xử lý khi kéo thả card
    if (activeDragItemType === ACTIVE_DRAG_ITEM_TYPE.CARD) {
      // activeDraggingCard là cái card đang được kéo
      const { id: activeDraggingCardId, data: { current: activeDraggingCardData } } = active
      // overCard: là cái card đang tương tác trên hoặc dưới so với cái card được kéo ở trên
      const { id: overCardId } = over

      //Tìm 2 cái columns theo cardId
      const activeColumn = findColumnByCardId(activeDraggingCardId)
      const overColumn = findColumnByCardId(overCardId)

      if (!activeColumn || !overColumn) return
      // Kéo thả card giữa 2 column khác nhau
      if (oldColumnWhenDraggingCard._id !== overColumn._id) {
        moveCardBetweenDifferentColumns(
          overColumn,
          overCardId,
          active,
          over,
          activeColumn,
          activeDraggingCardId,
          activeDraggingCardData,
          'handlerDragEnd'
        )
      } else {
        // Xử lý khi kéo thả card trong cùng column
        // lấy vị trí cũ từ oldColumnWhenDraggingCard
        const oldCardIndex = oldColumnWhenDraggingCard?.cards?.findIndex(c => c._id === activeDragItemId)
        // lấy vị trí mới từ overColumn
        const newCardIndex = overColumn?.cards?.findIndex(c => c._id === overCardId)

        // dùng arraymove vì kéo card trong cùng một column cũng giống kéo column trong cùng một board content
        const dndOrderedCards = arrayMove(oldColumnWhenDraggingCard?.cards, oldCardIndex, newCardIndex)
        const dndOrderedCardIds = dndOrderedCards.map(card => card._id)
        // Vẫn gọi update state ở đây để tránh delay hoặc flickering giao diện lúc kéo thả  cần phải chờ gọi api
        setOrderedColumns(prevColumns => {
          // Clone mảng OrderedCoumnsState cũ ra một cái mới để xử lý data rồi return - cập nhật lại OrderedCoumnsState mới
          const nextColumns = cloneDeep(prevColumns)

          // Tìm tới column đang thả
          const targetCoumn = nextColumns.find(column => column._id === overColumn._id)

          // cập nhật lại hai giá trị mới là card vầ cardOderIds trong tagetColumn
          targetCoumn.cards = dndOrderedCards
          targetCoumn.cardOrderIds = dndOrderedCardIds
          return nextColumns
        })
        moveCardInTheSameColumn(dndOrderedCards, dndOrderedCardIds, oldColumnWhenDraggingCard._id)
      }
    }
    // Xử lý khi kéo thả Column
    if (activeDragItemType === ACTIVE_DRAG_ITEM_TYPE.COLUMN) {
      if (active.id !== over.id) {
        // lấy vị trí cũ từ active
        const oldColumnIndex = orderedColumns.findIndex(c => c._id === active.id)
        // lấy vị trí mới từ over
        const newColumnIndex = orderedColumns.findIndex(c => c._id === over.id)
        // dùng arrayMove của dndKit để cập nhật lại vị trí phần tử trong mảng
        const dndOrderedColumns = arrayMove(orderedColumns, oldColumnIndex, newColumnIndex)
        // Vẫn gọi update state ở đây để tránh delay hoặc flickering giao diện lúc kéo thả  cần phải chờ gọi api
        setOrderedColumns(dndOrderedColumns)
        // gọi api cập nhật csdl
        moveColumns(dndOrderedColumns)
      }
    }

    setActiveDragItemId(null)
    setActiveDragItemType(null)
    setActiveDragItemData(null)
    setoldColumnWhenDraggingCard(null)
  }

  /**
   * Animation khi khả drop phần tử - Test bằng cách kéo xong thả trực tiếp và nhìn vào phần tử giữ chỗ OverLay
   */
  const customDropAnimation = defaultDropAnimationSideEffects({
    styles: {
      active: {
        opacity: '1'
      }
    }
  })

  // Custom  lại chiến lược thuật toán  phát hiện va chạm tối ưu cho việc kéo thả giữa 2 column sát nhau
  // args là các đối số, tham số
  const collisionDetectionStrategy = useCallback((args) => {
    if (activeDragItemType === ACTIVE_DRAG_ITEM_TYPE.COLUMN) {
      return closestCorners({ ...args })
    }
    // Tìm các phần giao nhau, va chạm với intersections với con trỏ
    const pointerIntersections = pointerWithin(args)
    // Nếu pointerIntersections là mảng rỗng thì return luôn không làm gì cả để tránh lỗi
    // Vì trường hợp pointerIntersections rỗng xảy ra khi kéo phần tử vào vị trí không phải là column hoặc card trong dự án này
    if (!pointerIntersections?.length) return
    // Thuật toán phát hiện va chạm sẽ trả về một mảng các va chạm ở đây(không cần bước này nữa)
    // const intersections = !!pointerIntersections?.length
    //   ? pointerIntersections
    //   : rectIntersection(args)

    // Tìm overId đầu tiên trong đám intersection trên
    let overId = getFirstCollision(pointerIntersections, 'id')

    if (overId) {
      // Nếu over là column thì sẽ tìm tới cardId gần nhất bên trong khu vực va chạm đó dựa vào thuật toán phát hiện va chạm closestCenter
      // hoặc closestCorners đều được, nhưng dùng closestCorners sẽ mượt mà hơn trong trường hợp này
      const checkColumn = orderedColumns.find(column => column._id === overId)
      if (checkColumn) {
        overId = closestCorners({
          ...args,
          droppableContainers: args.droppableContainers.filter(container => {
            return (container.id !== overId) && (checkColumn?.cardOrderIds.includes(container.id))
          })
        })[0]?.id
      }

      lastOveriId.current = overId
      return [{ id: overId }]
    }
    // Nếu overId là null thì trả về mảng rỗng tránh crash trang
    return lastOveriId.current ? [{ id: lastOveriId.current }] : []
  }, [activeDragItemType, orderedColumns])
  return (
    <DndContext
      sensors={sensors}
      // Thuật toán phát hiện va chạm( nếu không có thì card với cover lớn sẽ không kéo qua column được vì lúc này
      // nó đang bị conflict giữa card và column), nhưng có bug khi giữ giữa 2 column sát nhau
      // collisionDetection={closestCorners}
      // Custom nâng cao thuật toán phát hiện va chạm
      collisionDetection={collisionDetectionStrategy}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <Box sx={{
        bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#34495e' : '#1976d2'),
        width: '100%',
        height: (theme) => theme.trello.boardContentHeight,
        p: '10px 0'
      }}>
        <ListColumns
          columns={orderedColumns}/>
        <DragOverlay dropAnimation={customDropAnimation}>
          {!activeDragItemType && null}
          {(activeDragItemType === ACTIVE_DRAG_ITEM_TYPE.COLUMN) && <Column column={activeDragItemData} />}
          {(activeDragItemType === ACTIVE_DRAG_ITEM_TYPE.CARD) && <Card card={activeDragItemData} />}
        </DragOverlay>
      </Box>
    </DndContext>
  )
}

export default BoardContent