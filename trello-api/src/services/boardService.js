
import { slugify } from '~/utils/formaters'
import { boardModel } from '~/models/boardModel'
import ApiError from '~/utils/ApiError'
import { StatusCodes } from 'http-status-codes'
import { cloneDeep } from 'lodash'
import { columnModel } from '~/models/columnModel'
import { cardModel } from '~/models/cardModel'
import { DEFAULT_PAGE, DEFAULT_ITEM_PER_PAGE } from '~/utils/constants'

const createNew = async (userId, reqBody) => {
  try {
    const newBoard = {
      ...reqBody,
      slug: slugify(reqBody.title) // Tạo slug từ title
    }
    const createdBoard = await boardModel.createNew(userId, newBoard) // Gọi hàm tạo mới từ model
    const getNewBoard = await boardModel.findOneById(createdBoard.insertedId) // Lấy lại board vừa tạo
    return getNewBoard // Trả về board mới được tạo
  } catch (error) {
    throw error // Ném lỗi để middleware xử lý lỗi có thể bắt được
  }
}

const getDetail = async (userId, boardId) => {
  try {
    const board = await boardModel.getDetail(userId, boardId)
    if (!board) {
      throw new ApiError(StatusCodes.NOT_FOUND, 'Board not found!')
    }
    const resBoard = cloneDeep(board)
    resBoard.columns.forEach(column => {
      //column.cards = resBoard.cards.filter(card => card.columnId.toString() === column._id.toString())
      // hoặc dùng equals method do mongo cung cấp
      column.cards = resBoard.cards.filter(card => card.columnId.equals(column._id))
    })
    delete resBoard.cards

    return resBoard // Trả về resBoard mới được tạo
  } catch (error) {
    throw error // Ném lỗi để middleware xử lý lỗi có thể bắt được
  }
}

const update = async (boardId, reqBody) => {
  try {
    const updateData = {
      ...reqBody,
      updatedAt: Date.now()
    }
    const updatedBoard = await boardModel.update(boardId, updateData)
    return updatedBoard
  } catch (error) {
    throw error // Ném lỗi để middleware xử lý lỗi có thể bắt được
  }
}
const moveCardToDifferentColumn = async (reqBody) => {
  try {
    // Di chuyển card sang column khác
    // b1: Xóa _id của card ra khỏi column chứa nó, cập nhật cardOrderIds của column
    await columnModel.update(reqBody.prevColumnId, {
      cardOrderIds: reqBody.prevCardOrderIds,
      updatedAt: Date.now()
    })
    // b2: thêm _id của card di chuyển vào column mới, cập nhật cardOrderIds của column mới
    await columnModel.update(reqBody.nextColumnId, {
      cardOrderIds: reqBody.nextCardOrderIds,
      updatedAt: Date.now()
    })
    // b3: cập nhật lại trường columnId của card đã kéo thành _id column mới
    await cardModel.update(reqBody.currentCardId, {
      columnId: reqBody.nextColumnId
    })
    return { updateResult: 'Successfully!' }
  } catch (error) {
    throw error // Ném lỗi để middleware xử lý lỗi có thể bắt được
  }
}

const getBoards = async (userId, page, itemsPerPage, queryFilter) => {
  try {
    if (!page) page = DEFAULT_PAGE
    if (!itemsPerPage) itemsPerPage = DEFAULT_ITEM_PER_PAGE

    const results = await boardModel.getBoards(userId, parseInt(page, 10), parseInt(itemsPerPage, 10), queryFilter)
    return results
  } catch (error) {
    throw error
  }
}

export const boardService = {
  createNew,
  getDetail,
  update,
  moveCardToDifferentColumn,
  getBoards
}