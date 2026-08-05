import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  archiveLearnerGoalRequest,
  createLearnerGoalRequest,
  updateLearnerGoalRequest,
} from './api'
import { learnerGoalsQueryKey } from './queries'
import type { LearnerGoal } from './schemas'

export function useCreateLearnerGoalMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createLearnerGoalRequest,
    onSuccess: ({ goal }) => {
      queryClient.setQueryData<{ goals: LearnerGoal[] }>(
        learnerGoalsQueryKey,
        (current) => ({
          goals: [goal, ...(current?.goals ?? [])],
        }),
      )
    },
  })
}

export function useUpdateLearnerGoalMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateLearnerGoalRequest,
    onSuccess: ({ goal }) => {
      queryClient.setQueryData([...learnerGoalsQueryKey, goal.id], { goal })
      void queryClient.invalidateQueries({ queryKey: learnerGoalsQueryKey })
    },
  })
}

export function useArchiveLearnerGoalMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: archiveLearnerGoalRequest,
    onSuccess: ({ goal }) => {
      queryClient.setQueryData([...learnerGoalsQueryKey, goal.id], { goal })
      void queryClient.invalidateQueries({ queryKey: learnerGoalsQueryKey })
    },
  })
}
