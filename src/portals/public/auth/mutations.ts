import { useMutation } from '@tanstack/react-query'
import { signInPublicUser, signUpPublicUser } from './api'

export function useSignInPublicUserMutation() {
  return useMutation({ mutationFn: signInPublicUser })
}

export function useSignUpPublicUserMutation() {
  return useMutation({ mutationFn: signUpPublicUser })
}
