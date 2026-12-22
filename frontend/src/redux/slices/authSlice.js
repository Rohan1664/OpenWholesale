import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import authService from '../../services/authService'

const storedUser = (() => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null')
  } catch {
    return null
  }
})()

const initialState = {
  user: storedUser,
  token: localStorage.getItem('token') || null,
  isLoading: false,
  isError: false,
  isSuccess: false,
  message: '',
}

export const register = createAsyncThunk(
  'auth/register',
  async (userData, thunkAPI) => {
    try {
      return await authService.register(userData)
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message || 'Registration failed'
      )
    }
  }
)

export const login = createAsyncThunk(
  'auth/login',
  async (userData, thunkAPI) => {
    try {
      return await authService.login(userData)
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message || 'Login failed'
      )
    }
  }
)

export const getMe = createAsyncThunk(
  'auth/getMe',
  async (_, thunkAPI) => {
    try {
      return await authService.getMe()
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || error.message || 'Session expired'
      )
    }
  }
)

export const logout = createAsyncThunk('auth/logout', async () => {
  await authService.logout()
  return null
})

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    reset: (state) => {
      state.isLoading = false
      state.isError = false
      state.isSuccess = false
      state.message = ''
    },
    clearUser: (state) => {
      state.user = null
      state.token = null
      localStorage.removeItem('token')
      localStorage.removeItem('user')
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(register.pending, (state) => {
        state.isLoading = true
        state.isError = false
        state.message = ''
      })
      .addCase(register.fulfilled, (state, action) => {
        const data = action.payload?.data || action.payload
        state.isLoading = false
        state.isSuccess = true
        state.user = data
        state.token = data?.token || state.token
      })
      .addCase(register.rejected, (state, action) => {
        state.isLoading = false
        state.isError = true
        state.message = action.payload || 'Registration failed'
      })
      .addCase(login.pending, (state) => {
        state.isLoading = true
        state.isError = false
        state.isSuccess = false
        state.message = ''
      })
      .addCase(login.fulfilled, (state, action) => {
        const data = action.payload?.data || action.payload
        state.isLoading = false
        state.isSuccess = true
        state.user = data
        state.token = data?.token || null
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false
        state.isError = true
        state.isSuccess = false
        state.message = action.payload || 'Login failed'
      })
      .addCase(getMe.pending, (state) => {
        state.isLoading = true
        state.isError = false
      })
      .addCase(getMe.fulfilled, (state, action) => {
        const data = action.payload?.data || action.payload
        state.isLoading = false
        state.isSuccess = true
        state.user = data
        // The /me endpoint intentionally does not issue a new token.
        state.token = localStorage.getItem('token') || state.token
        localStorage.setItem('user', JSON.stringify(data))
      })
      .addCase(getMe.rejected, (state, action) => {
        state.isLoading = false
        state.isError = true
        state.message = action.payload || 'Session expired'
        state.user = null
        state.token = null
        localStorage.removeItem('token')
        localStorage.removeItem('user')
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null
        state.token = null
        state.isLoading = false
        state.isError = false
        state.isSuccess = false
        state.message = ''
      })
  },
})

export const { reset, clearUser } = authSlice.actions
export default authSlice.reducer
