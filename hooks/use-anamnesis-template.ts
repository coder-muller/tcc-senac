"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { archiveAnamnesisQuestion } from "@/server/anamnesis/archive-anamnesis-question"
import { archiveAnamnesisSection } from "@/server/anamnesis/archive-anamnesis-section"
import { createAnamnesisQuestion } from "@/server/anamnesis/create-anamnesis-question"
import { createAnamnesisSection } from "@/server/anamnesis/create-anamnesis-section"
import { deleteAnamnesisQuestion } from "@/server/anamnesis/delete-anamnesis-question"
import { deleteAnamnesisSection } from "@/server/anamnesis/delete-anamnesis-section"
import { getAnamnesisPermissions } from "@/server/anamnesis/get-anamnesis-permissions"
import { getAnamnesisTemplate } from "@/server/anamnesis/get-anamnesis-template"
import { reorderAnamnesisQuestions } from "@/server/anamnesis/reorder-anamnesis-questions"
import { reorderAnamnesisSections } from "@/server/anamnesis/reorder-anamnesis-sections"
import { seedAnamnesisTemplate } from "@/server/anamnesis/seed-anamnesis-template"
import { updateAnamnesisQuestion } from "@/server/anamnesis/update-anamnesis-question"
import { updateAnamnesisSection } from "@/server/anamnesis/update-anamnesis-section"
import { updateAnamnesisTerm } from "@/server/anamnesis/update-anamnesis-term"
import type {
  AnamnesisQuestionType,
  UpdateAnamnesisTermInput,
} from "@/server/anamnesis/anamnesis-schema"

export const anamnesisKeys = {
  all: ["anamnesis"] as const,
  template: ["anamnesis", "template"] as const,
  permissions: ["anamnesis", "permissions"] as const,
  customer: (customerId: string) =>
    ["anamnesis", "customer", customerId] as const,
}

async function unwrap<T>(promise: Promise<{ data: T } | { error: string }>) {
  const response = await promise

  if ("error" in response) {
    throw new Error(response.error)
  }

  return response.data
}

export function useAnamnesisPermissions() {
  return useQuery({
    queryKey: anamnesisKeys.permissions,
    queryFn: () => unwrap(getAnamnesisPermissions()),
  })
}

export function useAnamnesisTemplate(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: anamnesisKeys.template,
    enabled: options?.enabled ?? true,
    queryFn: () => unwrap(getAnamnesisTemplate()),
  })
}

export function useAnamnesisTemplateMutations() {
  const queryClient = useQueryClient()

  function invalidate() {
    return queryClient.invalidateQueries({ queryKey: anamnesisKeys.all })
  }

  const createSection = useMutation({
    mutationFn: (input: { title: string }) =>
      unwrap(createAnamnesisSection(input)),
    onSuccess: invalidate,
  })

  const updateSection = useMutation({
    mutationFn: (input: { id: string; title: string }) =>
      unwrap(updateAnamnesisSection(input)),
    onSuccess: invalidate,
  })

  const archiveSection = useMutation({
    mutationFn: (input: { id: string; archived: boolean }) =>
      unwrap(archiveAnamnesisSection(input)),
    onSuccess: invalidate,
  })

  const deleteSection = useMutation({
    mutationFn: (input: { id: string }) =>
      unwrap(deleteAnamnesisSection(input)),
    onSuccess: invalidate,
  })

  const reorderSections = useMutation({
    mutationFn: (input: { orderedIds: string[] }) =>
      unwrap(reorderAnamnesisSections(input)),
    onSuccess: invalidate,
  })

  const createQuestion = useMutation({
    mutationFn: (input: {
      sectionId: string
      label: string
      type: AnamnesisQuestionType
    }) => unwrap(createAnamnesisQuestion(input)),
    onSuccess: invalidate,
  })

  const updateQuestion = useMutation({
    mutationFn: (input: {
      id: string
      label: string
      type: AnamnesisQuestionType
    }) => unwrap(updateAnamnesisQuestion(input)),
    onSuccess: invalidate,
  })

  const archiveQuestion = useMutation({
    mutationFn: (input: { id: string; archived: boolean }) =>
      unwrap(archiveAnamnesisQuestion(input)),
    onSuccess: invalidate,
  })

  const deleteQuestion = useMutation({
    mutationFn: (input: { id: string }) =>
      unwrap(deleteAnamnesisQuestion(input)),
    onSuccess: invalidate,
  })

  const reorderQuestions = useMutation({
    mutationFn: (input: { sectionId: string; orderedIds: string[] }) =>
      unwrap(reorderAnamnesisQuestions(input)),
    onSuccess: invalidate,
  })

  const updateTerm = useMutation({
    mutationFn: (input: UpdateAnamnesisTermInput) =>
      unwrap(updateAnamnesisTerm(input)),
    onSuccess: invalidate,
  })

  const seedTemplate = useMutation({
    mutationFn: () => unwrap(seedAnamnesisTemplate()),
    onSuccess: invalidate,
  })

  return {
    createSection,
    updateSection,
    archiveSection,
    deleteSection,
    reorderSections,
    createQuestion,
    updateQuestion,
    archiveQuestion,
    deleteQuestion,
    reorderQuestions,
    updateTerm,
    seedTemplate,
  }
}
