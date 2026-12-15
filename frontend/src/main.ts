import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia()) // <--- ВОТ ЭТА СТРОКА ОЧЕНЬ ВАЖНА
app.use(router)

app.mount('#app')