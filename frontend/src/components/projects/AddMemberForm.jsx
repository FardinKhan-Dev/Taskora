import React from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { UserPlus, Loader2 } from 'lucide-react';
import { Input, Button} from '../ui/reusableComponents/index'; 
import { useAddMemberMutation } from '../../features/projects/projectsApi';

const AddMemberForm = ({ projectId, onClose }) => {
    const [addMember, { isLoading }] = useAddMemberMutation();
    
    const { register, handleSubmit, formState: { errors } } = useForm({
        defaultValues: {
            email: '',
            role: 'Member',
        }
    });

    const onSubmit = async (data) => {
        try {
            await addMember({ projectId, ...data }).unwrap(); 
            toast.success(`User with email "${data.email}" added as a ${data.role}.`);
            onClose();
        } catch (err) {
            const message = err?.data?.message || "Failed to add member. Check the email address or project permissions.";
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
                {...register("email", {
                    required: "Email is required.",
                    pattern: {
                        value: /^\S+@\S+$/i,
                        message: "Invalid email address format."
                    }
                })}
                error={errors.email?.message}
            />

            
            <select
                label="Assign Role"
                required
                {...register("role")}
            >
                <option value="Admin">Admin</option>
                <option value="Member">Member</option>
                <option value="Viewer">Viewer</option>
            </select>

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
                    className="w-auto px-6 bg-green-600 hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600"
                >
                    <UserPlus className="w-5 h-5 -ml-1" /> {isLoading ? 'Adding...' : 'Add Member'}
                </Button>
            </div>
        </form>
    );
};

export default AddMemberForm;