
export enum AuthView {
  LOGIN = 'LOGIN',
  SIGNUP = 'SIGNUP',
  FORGOT_PASSWORD = 'FORGOT_PASSWORD',
  VERIFICATION = 'VERIFICATION'
}

export interface UserData {
  email: string;
  isGoogleUser: boolean;
}
