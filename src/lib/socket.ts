import { Server } from 'socket.io';
import { db } from './db';

interface TaskUpdate {
  taskId: string;
  status?: string;
  assigneeId?: string;
  title?: string;
  description?: string;
}

export const setupSocket = (io: Server) => {
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    
    // Join project room for real-time updates
    socket.on('join-project', (projectId: string) => {
      socket.join(`project:${projectId}`);
      console.log(`Client ${socket.id} joined project ${projectId}`);
    });

    // Leave project room
    socket.on('leave-project', (projectId: string) => {
      socket.leave(`project:${projectId}`);
      console.log(`Client ${socket.id} left project ${projectId}`);
    });

    // Handle task status updates
    socket.on('task-update', async (data: TaskUpdate) => {
      try {
        const { taskId, status, assigneeId, title, description } = data;
        
        // Update task in database
        const updateData: any = {};
        if (status) {
          updateData.status = status;
          if (status === 'COMPLETED') {
            updateData.completedAt = new Date();
          } else {
            updateData.completedAt = null;
          }
        }
        if (assigneeId !== undefined) updateData.assigneeId = assigneeId;
        if (title !== undefined) updateData.title = title;
        if (description !== undefined) updateData.description = description;

        const updatedTask = await db.task.update({
          where: { id: taskId },
          data: updateData,
          include: {
            assignee: {
              select: {
                id: true,
                name: true,
                avatar: true
              }
            },
            creator: {
              select: {
                id: true,
                name: true
              }
            },
            project: {
              select: {
                id: true,
                name: true,
                color: true
              }
            }
          }
        });

        // Broadcast update to project room
        if (updatedTask.project) {
          io.to(`project:${updatedTask.projectId}`).emit('task-updated', updatedTask);
          console.log(`Task ${taskId} updated, broadcasting to project ${updatedTask.projectId}`);
        }

      } catch (error) {
        console.error('Error updating task:', error);
        socket.emit('error', { message: 'Failed to update task' });
      }
    });

    // Handle new task creation
    socket.on('task-created', async (taskData: any) => {
      try {
        const newTask = await db.task.create({
          data: {
            ...taskData,
            creatorId: 'current-user-id', // In real app, get from auth
          },
          include: {
            assignee: {
              select: {
                id: true,
                name: true,
                avatar: true
              }
            },
            creator: {
              select: {
                id: true,
                name: true
              }
            },
            project: {
              select: {
                id: true,
                name: true,
                color: true
              }
            }
          }
        });

        // Broadcast to project room
        if (newTask.project) {
          io.to(`project:${newTask.projectId}`).emit('task-created', newTask);
          console.log(`Task ${newTask.id} created, broadcasting to project ${newTask.projectId}`);
        }

      } catch (error) {
        console.error('Error creating task:', error);
        socket.emit('error', { message: 'Failed to create task' });
      }
    });

    // Handle task deletion
    socket.on('task-deleted', async (taskId: string) => {
      try {
        const task = await db.task.findUnique({
          where: { id: taskId },
          select: { projectId: true }
        });

        if (task) {
          await db.task.delete({
            where: { id: taskId }
          });

          // Broadcast deletion to project room
          io.to(`project:${task.projectId}`).emit('task-deleted', taskId);
          console.log(`Task ${taskId} deleted, broadcasting to project ${task.projectId}`);
        }

      } catch (error) {
        console.error('Error deleting task:', error);
        socket.emit('error', { message: 'Failed to delete task' });
      }
    });

    // Handle comments
    socket.on('comment-added', async (commentData: any) => {
      try {
        const newComment = await db.comment.create({
          data: {
            ...commentData,
            authorId: 'current-user-id', // In real app, get from auth
          },
          include: {
            author: {
              select: {
                id: true,
                name: true,
                avatar: true
              }
            }
          }
        });

        // Broadcast to project room
        io.to(`project:${commentData.taskId}`).emit('comment-added', newComment);
        console.log(`Comment added to task ${commentData.taskId}`);

      } catch (error) {
        console.error('Error adding comment:', error);
        socket.emit('error', { message: 'Failed to add comment' });
      }
    });

    // Handle typing indicators
    socket.on('typing', (data: { projectId: string; userId: string; isTyping: boolean }) => {
      socket.to(`project:${data.projectId}`).emit('user-typing', {
        userId: data.userId,
        isTyping: data.isTyping
      });
    });

    // Handle messages
    socket.on('message', (msg: { text: string; senderId: string }) => {
      // Echo: broadcast message only the client who send the message
      socket.emit('message', {
        text: `Echo: ${msg.text}`,
        senderId: 'system',
        timestamp: new Date().toISOString(),
      });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });

    // Send welcome message
    socket.emit('message', {
      text: 'Welcome to TaskFlow Real-time Server!',
      senderId: 'system',
      timestamp: new Date().toISOString(),
    });
  });
};