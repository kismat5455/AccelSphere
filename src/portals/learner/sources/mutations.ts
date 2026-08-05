import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createTextLearningSourceRequest,
  deleteLearningSourceRequest,
  uploadPdfLearningSourceRequest,
} from './api'
import { learningSourcesQueryKey } from './queries'

export function useCreateTextLearningSourceMutation(goalId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createTextLearningSourceRequest,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: learningSourcesQueryKey(goalId),
      }),
  })
}

export function useUploadPdfLearningSourceMutation(goalId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: uploadPdfLearningSourceRequest,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: learningSourcesQueryKey(goalId),
      }),
  })
}

export function useDeleteLearningSourceMutation(goalId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteLearningSourceRequest,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: learningSourcesQueryKey(goalId),
      }),
  })
}
