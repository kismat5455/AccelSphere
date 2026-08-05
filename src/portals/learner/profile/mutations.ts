import { useMutation, useQueryClient } from '@tanstack/react-query'
import { saveLearnerProfileRequest } from './api'
import { learnerProfileQueryKey } from './queries'

export function useSaveLearnerProfileMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: saveLearnerProfileRequest,
    onSuccess: (data) => {
      queryClient.setQueryData(learnerProfileQueryKey, data)
    },
  })
}
