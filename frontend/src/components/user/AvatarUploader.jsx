import React, { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { useUploadUserAvatarMutation } from '../../features/user/userApi';
import { Button, Card } from '../ui/reusableComponents/index';


const AvatarUploader = ({ profile }) => {
    const [uploadAvatar, { isLoading: isUploading }] = useUploadUserAvatarMutation();
    const [file, setFile] = useState(null);

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
        }
    };

    const handleUpload = async () => {
        if (!file) return;

        const formData = new FormData();
        formData.append('avatar', file);

        const toastId = toast.loading("Uploading avatar...");
        try {
            await uploadAvatar(formData).unwrap();
            toast.success("Avatar updated!", { id: toastId });
            setFile(null); 
            document.getElementById('avatar-upload').value = '';
        } catch (err) {
            toast.dismiss(toastId);
            console.error('Avater upload failed!', err)
        }
    };

    return (
        <Card className="p-6 flex flex-col items-center">
            <h3 className="text-2xl font-semibold mb-6 text-gray-900 dark:text-white">Profile Avatar</h3>
            
            <img 
                src={profile.avatarUrl || './public/profile.png'}
                alt="User Avatar"
                className="w-32 h-32 rounded-full object-cover mb-4 border-4 border-blue-200 dark:border-blue-600"
            />
            
            <input 
                type="file" 
                id="avatar-upload" 
                accept="image/*"
                onChange={handleFileChange} 
                className="hidden"
            />
            
            <div className="flex space-x-2 mt-4">
                <label 
                    htmlFor="avatar-upload" 
                    className="cursor-pointer py-2 px-4 rounded-lg bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 transition flex items-center"
                >
                    <ImageIcon className="w-5 h-5 mr-2" />
                    {file ? file.name : 'Select File'}
                </label>
                
                <Button 
                    onClick={handleUpload}
                    disabled={!file || isUploading}
                    loading={isUploading}
                    className="bg-green-600 hover:bg-green-700 text-white"
                >
                    Upload
                </Button>
            </div>
        </Card>
    );
};

export default AvatarUploader;