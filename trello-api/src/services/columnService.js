
import { columnModel } from '~/models/columnModel'
import { boardModel } from '~/models/boardModel'
import { cardModel } from '~/models/cardModel'
import ApiError from '~/utils/ApiError'
import { StatusCodes } from 'http-status-codes'

const createNew = async (reqBody) => {
  try {
    const newColumn = {
      ...reqBody
    }
    const createdColumn = await columnModel.createNew(newColumn)
    const getNewColumn = await columnModel.findOneById(createdColumn.insertedId)

    if (getNewColumn) {
      // Xử lý cấu trúc data ở đây trước khi trả về fontend
      getNewColumn.cards = []

      //  Cập nhật mảng columnOrderIds trong board chứa nó
      await boardModel.pushColumnOrderIds(getNewColumn)
    }
    return getNewColumn
  } catch (error) {
    throw error
  }
}

const update = async (columnId, reqBody) => {
  try {
    const updateData = {
      ...reqBody,
      updatedAt: Date.now()
    }
    const updatedColumn = await columnModel.update(columnId, updateData)
    return updatedColumn
  } catch (error) {
    throw error // Ném lỗi để middleware xử lý lỗi có thể bắt được
  }
}

const deleteItem = async (columnId) => {
  try {
    const targetConlumn = await columnModel.findOneById(columnId)
    if (!targetConlumn) {
      throw new ApiError(StatusCodes.NOT_FOUND, 'Column not found!')
    }
    // Xóa column
    await columnModel.deleteOneById(columnId)
    // Xóa card
    await cardModel.deleteManyByColumnId(columnId)
    // Xóa columnId ra khỏi mảng columnOrderIds của board chứa nó
    await boardModel.pullColumnOrderIds(targetConlumn)
    return { deleteResult: 'Column and its card deleted successfully!' }
  } catch (error) {
    throw error // Ném lỗi để middleware xử lý lỗi có thể bắt được
  }
}

export const columnService = {
  createNew,
  update,
  deleteItem
}