import { Server as SocketIOServer } from 'socket.io';
import fp from 'fastify-plugin';


const socketioPlugin = async (fastify, options) => {
    
    
    const io = new SocketIOServer(fastify.server, {
        cors: {
            origin: process.env.FRONTEND_URL, 
            methods: ["GET", "POST"],
            credentials: true
        }
    });

    fastify.decorate('io', io); 

    
    io.on('connection', (socket) => {
        const userId = socket.user.id;
        console.log(`Socket connected: ${socket.id} (User: ${userId})`);
        
        socket.join(userId); 


        socket.on('joinProjects', (projectIds) => {
            if (Array.isArray(projectIds)) {
                projectIds.forEach(projectId => {
                    socket.join(`project:${projectId}`); 
                });
            }
        });


        socket.on('leaveProject', (projectId) => {
            if (projectId) {
                socket.leave(`project:${projectId}`);
            }
        });
        
       
        socket.on('disconnect', () => {
            console.log(`Socket disconnected: ${socket.id}`);
        });
    });

    fastify.addHook('onClose', (instance, done) => {
        io.close();
        done();
    });
};

export default fp(socketioPlugin);