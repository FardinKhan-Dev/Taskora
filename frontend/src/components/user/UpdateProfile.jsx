import React from 'react';
import { Edit } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useUpdateUserProfileMutation } from '../../features/user/userApi';
import { updateProfileSchema } from '../../../../backend/src/utils/schemas/userSchema';
import { Button, Input, Card } from '../ui/reusableComponents/index';


const UpdateProfile = ({ profile }) => {
    const { register, handleSubmit, formState: { errors } } = useForm({
        defaultValues: {
            name: profile?.name || '',
            email: profile?.email || ''
        },
        resolver: zodResolver(updateProfileSchema),
    });
    const [updateProfile, { isLoading: isUpdating }] = useUpdateUserProfileMutation();

    const onSubmit = async (data) => {
        const toastId = toast.loading("Updating profile...");
        try {
            await updateProfile(data).unwrap();
            toast.success("Profile updated successfully!", { id: toastId });
        } catch (err) {
            toast.dismiss(toastId);
            console.error('Profile update failed!', err)
        }
    };
    
    return (
        <Card className="p-6">
            <h3 className="text-2xl font-semibold mb-6 text-gray-900 dark:text-white">Basic Information</h3>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
                    <Input
                        id="name"
                        type="text"
                        {...register("name", { required: "Name is required." })}
                        error={errors.name?.message}
                        className="mt-1 block w-full"
                        disabled={isUpdating}
                    />
                </div>
                <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
                    <Input
                        id="email"
                        type="email"
                        {...register("email", { 
                            required: "Email is required.",
                            pattern: { value: /^\S+@\S+$/i, message: "Invalid email address." }
                        })}
                        error={errors.email?.message}
                        className="mt-1 block w-full"
                        disabled={isUpdating}
                    />
                </div>
                <Button 
                    type="submit" 
                    className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white"
                    loading={isUpdating}
                >
                    <Edit className="w-5 h-5 mr-2" /> Save Changes
                </Button>
            </form>
        </Card>
    );
};

export default UpdateProfile;