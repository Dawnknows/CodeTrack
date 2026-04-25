export const GLOBAL_SETTINGS_STORAGE_KEY = 'codetrack_global_settings_v1'

const dict = {
  zh: {
    navHome: '首页',
    navProblemset: '题库',
    navStats: '统计',
    navMine: '个人',
    login: '登录',
    register: '注册',
    checkin: '打卡',
    checkedIn: '已打卡',
    luckToday: '今日运势',
    checkinTime: '打卡时间',
    loginRequired: '请先登录',
    username: '用户名',
    password: '密码',
    confirmPassword: '确认密码',
    nickname: '昵称',
    logout: '登出',
    changePassword: '修改密码',
    uploadAvatar: '上传头像',
    chooseFile: '选择文件',
    noFileSelected: '未选择文件'
  },
  en: {
    navHome: 'Home',
    navProblemset: 'Problemset',
    navStats: 'Stats',
    navMine: 'Profile',
    login: 'Login',
    register: 'Register',
    checkin: 'Check In',
    checkedIn: 'Checked In',
    luckToday: 'Today Luck',
    checkinTime: 'Check-in Time',
    loginRequired: 'Please login first',
    username: 'Username',
    password: 'Password',
    confirmPassword: 'Confirm Password',
    nickname: 'Nickname',
    logout: 'Logout',
    changePassword: 'Change Password',
    uploadAvatar: 'Upload Avatar',
    chooseFile: 'Choose File',
    noFileSelected: 'No file selected'
  }
}

export const getLanguage = () => {
  const raw = localStorage.getItem(GLOBAL_SETTINGS_STORAGE_KEY)
  try {
    const parsed = raw ? JSON.parse(raw) : null
    return parsed?.language === 'en-US' ? 'en' : 'zh'
  } catch {
    return 'zh'
  }
}

export const t = (lang, key) => dict[lang]?.[key] || dict.zh[key] || key
