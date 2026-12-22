import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import orderService from '../../services/orderService'

const initialState = {
  orders: [],
  currentOrder: null,
  creditSummary: null,
  isLoading: false,
  isError: false,
  isSuccess: false,
  message: '',
}

export const createOrder = createAsyncThunk(
  'order/create',
  async (orderData, thunkAPI) => {
    try {
      return await orderService.createOrder(orderData)
    } catch (error) {
      const message = error.response?.data?.message || error.message
      return thunkAPI.rejectWithValue(message)
    }
  }
)

export const getMyOrders = createAsyncThunk(
  'order/getMyOrders',
  async (_, thunkAPI) => {
    try {
      return await orderService.getMyOrders()
    } catch (error) {
      const message = error.response?.data?.message || error.message
      return thunkAPI.rejectWithValue(message)
    }
  }
)

export const getOrderById = createAsyncThunk(
  'order/getById',
  async (orderId, thunkAPI) => {
    try {
      return await orderService.getOrderById(orderId)
    } catch (error) {
      const message = error.response?.data?.message || error.message
      return thunkAPI.rejectWithValue(message)
    }
  }
)

export const cancelOrder = createAsyncThunk(
  'order/cancel',
  async ({ orderId, reason }, thunkAPI) => {
    try {
      return await orderService.cancelOrder(orderId, reason)
    } catch (error) {
      const message = error.response?.data?.message || error.message
      return thunkAPI.rejectWithValue(message)
    }
  }
)

export const orderSlice = createSlice({
  name: 'order',
  initialState,
  reducers: {
    reset: (state) => {
      state.isLoading = false
      state.isError = false
      state.isSuccess = false
      state.message = ''
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createOrder.pending, (state) => {
        state.isLoading = true
      })
      .addCase(createOrder.fulfilled, (state, action) => {
        state.isLoading = false
        state.isSuccess = true
        state.currentOrder = action.payload.data
      })
      .addCase(createOrder.rejected, (state, action) => {
        state.isLoading = false
        state.isError = true
        state.message = action.payload
      })
      .addCase(getMyOrders.pending, (state) => {
        state.isLoading = true
      })
      .addCase(getMyOrders.fulfilled, (state, action) => {
        state.isLoading = false
        state.isSuccess = true
        state.orders = action.payload.data
        state.creditSummary = action.payload.creditSummary || null
      })
      .addCase(getMyOrders.rejected, (state, action) => {
        state.isLoading = false
        state.isError = true
        state.message = action.payload
      })
      .addCase(getOrderById.pending, (state) => {
        state.isLoading = true
      })
      .addCase(getOrderById.fulfilled, (state, action) => {
        state.isLoading = false
        state.isSuccess = true
        state.currentOrder = action.payload.data
      })
      .addCase(getOrderById.rejected, (state, action) => {
        state.isLoading = false
        state.isError = true
        state.message = action.payload
      })
      .addCase(cancelOrder.pending, (state) => {
        state.isLoading = true
      })
      .addCase(cancelOrder.fulfilled, (state, action) => {
        state.isLoading = false
        state.isSuccess = true
        if (state.currentOrder && state.currentOrder._id === action.payload.data._id) {
          state.currentOrder = action.payload.data
        }
        state.orders = state.orders.map(order =>
          order._id === action.payload.data._id ? action.payload.data : order
        )
      })
      .addCase(cancelOrder.rejected, (state, action) => {
        state.isLoading = false
        state.isError = true
        state.message = action.payload
      })
  },
})

export const { reset } = orderSlice.actions
export default orderSlice.reducer