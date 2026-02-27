//import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '~/App.jsx'
import CssBaseline from '@mui/material/CssBaseline'
import { GlobalStyles } from '@mui/material'
import { Experimental_CssVarsProvider as CssVarsProvider } from '@mui/material/styles'
import theme from '~/theme'

//cấu hình react-toastify
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

// cấu hình material ui comfirm
import { ConfirmProvider } from 'material-ui-confirm'
import { store } from '~/redux/store'

// Cấu hình react router dom với browserRouter
import { BrowserRouter } from 'react-router-dom'

// config redux
import { Provider } from 'react-redux'
// Cấu hình redux persist
import { PersistGate } from 'redux-persist/integration/react'
import { persistStore } from 'redux-persist'
const persistor = persistStore(store)

// kỹ thuật inject store: khi cần dùng store ở phàm vi ngoài component
import { injectStore } from '~/utils/authorizaAxios'
import PageLoadingSpinner from './components/Loading/PageLodingSpinner'
injectStore(store)

ReactDOM.createRoot(document.getElementById('root')).render(
  // router
  <BrowserRouter basename='/'>
    {/* redux */}
    <Provider store={store}>
      <PersistGate persistor={persistor} loading={<PageLoadingSpinner />}>
        {/* theme */}
        <CssVarsProvider theme={theme}>
          {/* confirm all page */}
          <ConfirmProvider defaultOptions={{
            cancellationText: 'Cancel',
            confirmationText: 'Confirm',
            allowClose: false,
            confirmationButtonProps: { color: 'secondary', variant: 'outlined' },
            cancellationButtonProps: { color: 'inherit' }
          }}>
            <GlobalStyles styles={{ a: { textDecoration: 'none' } }}/>
            <CssBaseline />
            <App />
            <ToastContainer position='bottom-left' />
          </ConfirmProvider>
        </CssVarsProvider>
      </PersistGate>
    </Provider>
  </BrowserRouter>
)
