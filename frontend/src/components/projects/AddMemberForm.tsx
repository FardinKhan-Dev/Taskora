import React from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { UserPlus } from 'lucide-react';
import { Input, Button } from '../ui/reusableComponents/index';
import { useAddMemberMutation } from '../../features/projects/projectsApi';

export interface AddMemberFormProps {
  projectId: string;
  onClose: () => void;
}

interface FormValues {
  email: string;
  role: 'Admin' | 'Member' | 'Viewer';
}

const AddMemberForm: React.FC<AddMemberFormProps> = ({ projectId, onClose }) => {
  const [addMember, { isLoading }] = useAddMemberMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      email: '',
      role: 'Member',
    },
  });

  const onSubmit = async (data: FormValues) => {
    try {
      await addMember({ projectId, ...data }).unwrap();
      toast.success(`User with email "${data.email}" added as a ${data.role}.`);
      onClose();
    } catch (err: any) {
      const message =
        err?.data?.message ||
        'Failed to add member. Check the email address or project permissions.';
      toast.error(message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <Input
        label="User Email Address"
        placeholder="user@example.com"
        required
        type="email"
        {...register('email', {
          required: 'Email is required.',
          pattern: {
            value: /^\S+@\S+$/i,
            message: 'Invalid email address format.',
          },
        })}
        error={errors.email?.message}
      />

      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-white/70">Assign Role</label>
        <select
          {...register('role')}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none transition bg-white/5 text-white border-white/10 focus:border-brand-500"
        >
          <option value="Admin" className="bg-[#18181b] text-white">
            Admin
          </option>
          <option value="Member" className="bg-[#18181b] text-white">
            Member
          </option>
          <option value="Viewer" className="bg-[#18181b] text-white">
            Viewer
          </option>
        </select>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button
          type="button"
          variant="secondary"
          onClick={onClose}
          disabled={isLoading}
          className="w-24"
        >
          Cancel
        </Button>

        <Button
          type="submit"
          loading={isLoading}
          className="w-auto px-6 bg-green-600 hover:bg-green-700 text-white"
        >
          <UserPlus className="w-5 h-5 -ml-1" /> {isLoading ? 'Adding...' : 'Add Member'}
        </Button>
      </div>
    </form>
  );
};

export default AddMemberForm;
