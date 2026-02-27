import { MongoClient, ServerApiVersion } from 'mongodb'
import { env } from '~/config/environment'

// khởi tạo đối tượng trelloDatabaseInstance ban đầu là null vì chưa kết nối đến database
let trelloDatabaseInstance = null
// khởi tạo một đôi tượng mongoClientInstance để kết nối đến database
const mongoClientInstance = new MongoClient(env.MONGODB_URI, {
  // Lưu ý: serverApi có từ phiên bản 5.0.0 trở lên, có thể không cần dúng nó, nếu dùng chúng ta sẽ chỉ định một Stable API version của mongodb
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true
  }
})

//Kết nối tới db
export const CONNECT_DB = async () => {
  await mongoClientInstance.connect()
  // kết nối thành công thì gán giá trị db_name cho trelloDatabaseInstance
  trelloDatabaseInstance = mongoClientInstance.db(env.DATABASE_NAME)
}

export const GET_DB = () => {
  if (!trelloDatabaseInstance) {
    throw new Error('Must connect to database first!')
  }
  return trelloDatabaseInstance
}

export const CLOSE_DB = async () => {
  if (mongoClientInstance) {
    await mongoClientInstance.close()
    trelloDatabaseInstance = null
  }
}