import { StatusCodes } from 'http-status-codes'
import { boardService } from '~/services/boardService'

const createNew = async (req, res, next) => {
  try {
    const userId = req.jwtDecoded._id
    //console.log(req.body)
    //Điều hướng dữ liệu sang service để xử lý nghiệp vụ
    const createdBoard = await boardService.createNew(userId, req.body)
    //Có kết quả thì trả về cho client
    res.status(StatusCodes.CREATED).json(createdBoard)
  } catch (error) {
    next(error) // Gọi next để chuyển lỗi cho middleware xử lý lỗi
  }
}

const getDetail = async (req, res, next) => {
  try {
    //console.log(req.params)
    const userId = req.jwtDecoded._id
    const boardId = req.params.id
    const board = await boardService.getDetail(userId, boardId)
    res.status(StatusCodes.OK).json(board)
  } catch (error) {
    next(error) // Gọi next để chuyển lỗi cho middleware xử lý lỗi
  }
}

const update = async (req, res, next) => {
  try {
    const boardId = req.params.id
    const updateBoard = await boardService.update(boardId, req.body)
    res.status(StatusCodes.OK).json(updateBoard)
  } catch (error) {
    next(error) // Gọi next để chuyển lỗi cho middleware xử lý lỗi
  }
}
const moveCardToDifferentColumn = async (req, res, next) => {
  try {
    const result = await boardService.moveCardToDifferentColumn(req.body)
    res.status(StatusCodes.OK).json(result)
  } catch (error) {
    next(error)
  }
}

const getBoards = async (req, res, next) => {
  try {
    const userId = req.jwtDecoded._id
    const { page, itemsPerPage, q } = req.query
    const queryFilter = q
    const result = await boardService.getBoards(userId, page, itemsPerPage, queryFilter)

    res.status(StatusCodes.OK).json(result)
  } catch (error) {
    next(error)
  }
}
export const boardController = {
  createNew,
  getDetail,
  update,
  moveCardToDifferentColumn,
  getBoards
}