import * as yup from 'yup';

export const loginSchema = yup.object().shape({
  identifier: yup
    .string()
    .trim()
    .required('Email or mobile number is required')
    .test('email-or-phone', 'Enter a valid email address or 10-digit mobile number', (value) => {
      if (!value) return false;
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      const isPhone = /^[6-9]\d{9}$/.test(value.replace(/\s+/g, ''));
      return isEmail || isPhone;
    }),
  password: yup
    .string()
    .required('Password is required')
    .min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = yup.object().shape({
  name: yup
    .string()
    .trim()
    .required('Full name is required')
    .min(3, 'Full name must be at least 3 characters'),
  email: yup
    .string()
    .trim()
    .email('Enter a valid email address')
    .required('Email address is required'),
  phone: yup
    .string()
    .trim()
    .required('Mobile number is required')
    .matches(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  zone: yup.string().required('Please select your zone'),
  ward: yup.string().required('Please select your ward'),
  password: yup
    .string()
    .required('Password is required')
    .min(6, 'Password must be at least 6 characters'),
  confirmPassword: yup
    .string()
    .required('Please confirm your password')
    .oneOf([yup.ref('password')], 'Passwords do not match'),
});

export const forgotPasswordSchema = yup.object().shape({
  email: yup
    .string()
    .trim()
    .email('Enter a valid email address')
    .required('Registered email address is required'),
});

export const complaintSchema = yup.object().shape({
  poleId: yup
    .string()
    .trim()
    .required('Pole ID is required')
    .min(2, 'Enter a valid Pole ID (e.g., POLE-104)'),
  zone: yup.string().required('Please select a zone'),
  ward: yup.string().required('Please select a ward'),
  issueType: yup.string().required('Please select an issue type'),
  description: yup
    .string()
    .trim()
    .required('Please describe the street light issue')
    .min(10, 'Description must be at least 10 characters'),
});

export const feedbackSchema = yup.object().shape({
  description: yup
    .string()
    .trim()
    .required('Please share brief feedback about the repair')
    .min(5, 'Feedback must be at least 5 characters'),
});

export const repairCompletionSchema = yup.object().shape({
  repairDescription: yup
    .string()
    .trim()
    .required('Repair description is required')
    .min(10, 'Please enter at least 10 characters describing the repair work'),
});

export const wiremanFormSchema = yup.object().shape({
  name: yup
    .string()
    .trim()
    .required('Full name is required')
    .min(3, 'Full name must be at least 3 characters'),
  employeeId: yup
    .string()
    .trim()
    .required('Employee ID is required')
    .min(2, 'Enter a valid Employee ID'),
  email: yup
    .string()
    .trim()
    .email('Enter a valid email address')
    .required('Email is required'),
  phone: yup
    .string()
    .trim()
    .required('Mobile number is required')
    .matches(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  zone: yup.string().required('Please select a zone'),
  ward: yup.string().required('Please select a ward'),
});
