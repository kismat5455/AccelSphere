import { useMutation } from '@tanstack/react-query'
import { signOutLearner } from './api'

export function useSignOutLearnerMutation() {
  return useMutation({ mutationFn: signOutLearner })
}
