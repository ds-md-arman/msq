import { z } from 'zod'
import { PAYMENT_METHODS } from '../types/entities'

export const signInSchema = z.object({
  email: z
    .string()
    .min(1, 'validation.emailRequired')
    .email('validation.emailInvalid'),
  password: z
    .string()
    .min(1, 'validation.passwordRequired')
    .min(6, 'validation.passwordMin'),
})

export type SignInValues = z.infer<typeof signInSchema>

export const areaSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'validation.areaNameRequired')
    .max(80, 'validation.areaNameMax'),
  description: z.string().trim().max(200, 'validation.descriptionMax'),
})

export const houseSchema = z.object({
  houseCode: z
    .string()
    .trim()
    .min(1, 'validation.houseCodeRequired')
    .max(40, 'validation.houseCodeMax'),
  areaId: z.string().min(1, 'validation.areaRequired'),
  address: z.string().trim().max(200, 'validation.addressMax'),
})

const contactNumberSchema = z
  .string()
  .trim()
  .max(30, 'validation.contactMax')
  .refine(
    (value) => value === '' || /^[0-9+()\-\s]{6,20}$/.test(value),
    'validation.contactInvalid',
  )

const jamatTimeSchema = z
  .string()
  .trim()
  .refine((value) => value === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(value), 'validation.timeInvalid')

function coordinateSchema(limit: number, message: string) {
  return z
    .string()
    .trim()
    .refine((value) => {
      const number = Number(value)
      return value !== '' && Number.isFinite(number) && Math.abs(number) <= limit
    }, message)
}

export const mosqueSettingsSchema = z.object({
  mosqueName: z
    .string()
    .trim()
    .min(1, 'validation.mosqueNameRequired')
    .max(80, 'validation.mosqueNameMax'),
  address: z.string().trim().max(200, 'validation.addressMax'),
  contactNumber: contactNumberSchema,
  currency: z.literal('BDT'),
  defaultLanguage: z.enum(['en', 'bn']),
  city: z.string().trim().min(1),
  latitude: coordinateSchema(90, 'validation.latitudeInvalid'),
  longitude: coordinateSchema(180, 'validation.longitudeInvalid'),
  calcMethod: z.enum(['Karachi', 'MuslimWorldLeague', 'Egyptian', 'UmmAlQura']),
  asrMadhab: z.enum(['hanafi', 'shafi']),
  jamatFajr: jamatTimeSchema,
  jamatDhuhr: jamatTimeSchema,
  jamatAsr: jamatTimeSchema,
  jamatMaghrib: jamatTimeSchema,
  jamatIsha: jamatTimeSchema,
  jamatJumuah: jamatTimeSchema,
})

export type MosqueSettingsValues = z.infer<typeof mosqueSettingsSchema>

export const familySchema = z.object({
  familyName: z
    .string()
    .trim()
    .min(1, 'validation.familyNameRequired')
    .max(80, 'validation.familyNameMax'),
  houseId: z.string().min(1, 'validation.houseRequired'),
  contactNumber: contactNumberSchema,
})

const amountSchema = z
  .string()
  .trim()
  .min(1, 'validation.amountRequired')
  .refine((value) => /^\d+(\.\d{1,2})?$/.test(value), 'validation.amountInvalid')
  .refine((value) => {
    const amount = Number(value)
    return amount > 0 && amount <= 1_000_000
  }, 'validation.amountRange')

export const contributionTypeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'validation.typeNameRequired')
    .max(80, 'validation.typeNameMax'),
  defaultAmount: amountSchema,
})

export const generateDuesSchema = z.object({
  contributionTypeId: z.string().min(1, 'validation.typeRequired'),
  period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'validation.periodInvalid'),
})

const paymentDetails = {
  paymentMethod: z.enum(PAYMENT_METHODS),
  collectedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'validation.dateInvalid'),
  reference: z.string().trim().max(80, 'validation.referenceMax'),
  note: z.string().trim().max(200, 'validation.noteMax'),
}

function refinePaymentDetails(
  values: {
    paymentMethod: (typeof PAYMENT_METHODS)[number]
    collectedOn: string
    reference: string
  },
  ctx: z.RefinementCtx,
) {
  if (values.paymentMethod !== 'cash' && values.reference.length === 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['reference'],
      message: 'validation.referenceRequired',
    })
  }

  const [year, month, day] = values.collectedOn.split('-').map(Number)
  const selected = new Date(year, month - 1, day)
  if (
    selected.getFullYear() !== year ||
    selected.getMonth() !== month - 1 ||
    selected.getDate() !== day
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['collectedOn'],
      message: 'validation.dateInvalid',
    })
    return
  }

  const today = new Date()
  today.setHours(23, 59, 59, 999)
  if (selected.getTime() > today.getTime()) {
    ctx.addIssue({
      code: 'custom',
      path: ['collectedOn'],
      message: 'validation.dateFuture',
    })
  }
}

export const collectionSchema = z
  .object(paymentDetails)
  .superRefine(refinePaymentDetails)

export const financialEntrySchema = z.object({
  type: z.enum(['income', 'expense', 'reversal', 'adjustment']),
  category: z.string().trim().min(1, 'validation.categoryRequired').max(80, 'validation.categoryMax'),
  amount: amountSchema,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'validation.dateInvalid'),
  referenceId: z.string().trim().max(120, 'validation.referenceMax'),
  note: z.string().trim().max(200, 'validation.noteMax'),
}).superRefine((values, ctx) => {
  const [year, month, day] = values.date.split('-').map(Number)
  const selected = new Date(year, month - 1, day)
  if (selected.getFullYear() !== year || selected.getMonth() !== month - 1 || selected.getDate() !== day) {
    ctx.addIssue({ code: 'custom', path: ['date'], message: 'validation.dateInvalid' })
  }
  if ((values.type === 'reversal' || values.type === 'adjustment') && values.referenceId.length === 0) {
    ctx.addIssue({ code: 'custom', path: ['referenceId'], message: 'validation.referenceRequiredForCorrection' })
  }
  if ((values.type === 'reversal' || values.type === 'adjustment') && values.note.length === 0) {
    ctx.addIssue({ code: 'custom', path: ['note'], message: 'validation.noteRequiredForCorrection' })
  }
})

const userProfileBase = {
  displayName: z.string().trim().min(1, 'validation.nameRequired').max(80, 'validation.nameMax'),
  email: z.string().trim().min(1, 'validation.emailRequired').email('validation.emailInvalid'),
  role: z.enum(['admin', 'collector']),
  assignedAreaIds: z.array(z.string()),
  active: z.boolean(),
}

export const userCreateSchema = z
  .object({
    ...userProfileBase,
    uid: z.string().trim().max(128, 'validation.uidMax').optional().or(z.literal('')),
    password: z.string().optional().or(z.literal('')),
  })
  .superRefine((v, ctx) => {
    const uid = v.uid?.trim()
    const pw = v.password ?? ''
    if (!uid && pw.length < 6) {
      ctx.addIssue({ code: 'custom', path: ['password'], message: pw.length ? 'validation.passwordMin' : 'validation.passwordRequired' })
    }
  })

export const userEditSchema = z.object({
  ...userProfileBase,
})

export type AreaValues = z.infer<typeof areaSchema>
export type HouseValues = z.infer<typeof houseSchema>
export type FamilyValues = z.infer<typeof familySchema>
export type ContributionTypeValues = z.infer<typeof contributionTypeSchema>
export type GenerateDuesValues = z.infer<typeof generateDuesSchema>
export type CollectionValues = z.infer<typeof collectionSchema>
export type FinancialEntryValues = z.infer<typeof financialEntrySchema>
export type UserCreateValues = z.infer<typeof userCreateSchema>
export type UserEditValues = z.infer<typeof userEditSchema>

export const noticeSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'validation.noticeTitleRequired')
    .max(80, 'validation.noticeTitleMax'),
  body: z
    .string()
    .trim()
    .min(1, 'validation.noticeBodyRequired')
    .max(1000, 'validation.noticeBodyMax'),
  pinned: z.boolean(),
})

export type NoticeValues = z.infer<typeof noticeSchema>

const goalSchema = z
  .string()
  .trim()
  .refine((value) => {
    if (value === '') return true
    if (!/^\d+(\.\d{1,2})?$/.test(value)) return false
    return Number(value) <= 100_000_000
  }, 'validation.goalInvalid')

export const fundSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'validation.fundNameRequired')
    .max(80, 'validation.fundNameMax'),
  goal: goalSchema,
})

export type FundValues = z.infer<typeof fundSchema>

export const donationSchema = z.object({
  fundId: z.string(),
  amount: amountSchema,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'validation.dateInvalid'),
  donorName: z.string().trim().max(80, 'validation.nameMax'),
  note: z.string().trim().max(200, 'validation.noteMax'),
})

export type DonationValues = z.infer<typeof donationSchema>
