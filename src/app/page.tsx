"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Calendar, CheckCircle, Circle, Clock, Plus, Search, User, Users, MessageSquare, Trash2, LogOut } from "lucide-react"

interface Task {
  id: string
  title: string
  description?: string
  status: "TODO" | "IN_PROGRESS" | "REVIEW" | "COMPLETED"
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
  dueDate?: string
  assignee?: {
    id: string
    name?: string
    avatar?: string
  }
  creator?: {
    id: string
    name?: string
  }
  project?: {
    id: string
    name: string
    color: string
  }
  comments?: Comment[]
}

interface Project {
  id: string
  name: string
  description?: string
  color: string
  status: "ACTIVE" | "ARCHIVED" | "COMPLETED"
  memberCount: number
  taskCount: number
}

interface Comment {
  id: string
  content: string
  createdAt: string
  author: {
    id: string
    name: string
    avatar?: string
  }
}

interface User {
  id: string
  name: string
  email: string
  avatar?: string
  role: string
}

const mockTasks: Task[] = [
  {
    id: "1",
    title: "Design new landing page",
    description: "Create wireframes and mockups for the new landing page design",
    status: "IN_PROGRESS",
    priority: "HIGH",
    dueDate: "2025-08-20",
    assignee: {
      id: "1",
      name: "John Doe",
      avatar: ""
    },
    creator: {
      id: "1",
      name: "You"
    },
    project: {
      id: "1",
      name: "Website Redesign",
      color: "#3B82F6"
    }
  },
  {
    id: "2",
    title: "Fix authentication bug",
    description: "Users are unable to login with social accounts",
    status: "TODO",
    priority: "URGENT",
    dueDate: "2025-08-18",
    assignee: {
      id: "2",
      name: "Jane Smith",
      avatar: ""
    },
    creator: {
      id: "1",
      name: "You"
    },
    project: {
      id: "2",
      name: "Bug Fixes",
      color: "#EF4444"
    }
  },
  {
    id: "3",
    title: "Write API documentation",
    description: "Document all REST API endpoints with examples",
    status: "REVIEW",
    priority: "MEDIUM",
    dueDate: "2025-08-25",
    assignee: {
      id: "1",
      name: "You",
      avatar: ""
    },
    creator: {
      id: "3",
      name: "Mike Johnson"
    },
    project: {
      id: "3",
      name: "Documentation",
      color: "#10B981"
    }
  }
]

const mockProjects: Project[] = [
  {
    id: "1",
    name: "Website Redesign",
    description: "Complete overhaul of company website",
    color: "#3B82F6",
    status: "ACTIVE",
    memberCount: 3,
    taskCount: 8
  },
  {
    id: "2",
    name: "Bug Fixes",
    description: "Critical bugs and issues",
    color: "#EF4444",
    status: "ACTIVE",
    memberCount: 2,
    taskCount: 5
  },
  {
    id: "3",
    name: "Documentation",
    description: "API and user documentation",
    color: "#10B981",
    status: "ACTIVE",
    memberCount: 1,
    taskCount: 3
  }
]

const getStatusColor = (status: Task["status"]) => {
  switch (status) {
    case "TODO": return "bg-gray-100 text-gray-800"
    case "IN_PROGRESS": return "bg-blue-100 text-blue-800"
    case "REVIEW": return "bg-yellow-100 text-yellow-800"
    case "COMPLETED": return "bg-green-100 text-green-800"
  }
}

const getPriorityColor = (priority: Task["priority"]) => {
  switch (priority) {
    case "LOW": return "border-l-green-400"
    case "MEDIUM": return "border-l-yellow-400"
    case "HIGH": return "border-l-orange-400"
    case "URGENT": return "border-l-red-400"
  }
}

const getPriorityText = (priority: Task["priority"]) => {
  switch (priority) {
    case "LOW": return "Low"
    case "MEDIUM": return "Medium"
    case "HIGH": return "High"
    case "URGENT": return "Urgent"
  }
}

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>(mockTasks)
  const [projects] = useState<Project[]>(mockProjects)
  const [selectedStatus, setSelectedStatus] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false)
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    priority: "MEDIUM" as Task["priority"],
    projectId: "",
    assigneeId: ""
  })
  const [socket, setSocket] = useState<WebSocket | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [activeTask, setActiveTask] = useState<Task | null>(null)
  const [newComment, setNewComment] = useState("")
  const [comments, setComments] = useState<Comment[]>([])
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [taskToDelete, setTaskToDelete] = useState<string | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  // Check authentication on mount
  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/auth/me')
      if (response.ok) {
        const userData = await response.json()
        setUser(userData.user)
      } else {
        router.push('/login')
      }
    } catch (error) {
      console.error('Auth check failed:', error)
      router.push('/login')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      setUser(null)
      router.push('/login')
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  useEffect(() => {
    if (loading || !user) return

    // Initialize WebSocket connection
    const ws = new WebSocket('ws://localhost:3001')
    
    ws.onopen = () => {
      console.log('WebSocket connected')
      setIsConnected(true)
      setSocket(ws)
    }
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      
      switch (data.type) {
        case 'task-updated':
          setTasks(prev => prev.map(task => 
            task.id === data.task.id ? data.task : task
          ))
          break
        case 'task-created':
          setTasks(prev => [data.task, ...prev])
          break
        case 'task-deleted':
          setTasks(prev => prev.filter(task => task.id !== data.taskId))
          break
        case 'comment-added':
          if (data.taskId === activeTask?.id) {
            setComments(prev => [data.comment, ...prev])
          }
          break
      }
    }
    
    ws.onclose = () => {
      console.log('WebSocket disconnected')
      setIsConnected(false)
      setSocket(null)
    }
    
    return () => {
      ws.close()
    }
  }, [user, loading, activeTask])

  useEffect(() => {
    if (activeTask && socket && isConnected) {
      // Join project room for real-time updates
      socket.send(JSON.stringify({
        type: 'join-project',
        projectId: activeTask.project?.id || ''
      }))
    }
  }, [activeTask, socket, isConnected])

  const filteredTasks = tasks.filter(task => {
    const matchesStatus = selectedStatus === "all" || task.status === selectedStatus
    const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         task.description?.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesStatus && matchesSearch
  })

  const handleCreateTask = () => {
    const project = projects.find(p => p.id === newTask.projectId)
    const task: Task = {
      id: Date.now().toString(),
      title: newTask.title,
      description: newTask.description,
      status: "TODO",
      priority: newTask.priority,
      project: project ? { id: project.id, name: project.name, color: project.color } : undefined,
      creator: { id: user?.id || "1", name: user?.name || "You" }
    }
    
    // Send via WebSocket if connected
    if (socket && isConnected) {
      socket.send(JSON.stringify({
        type: 'task-created',
        taskData: {
          title: task.title,
          description: task.description,
          priority: task.priority,
          projectId: task.project?.id
        }
      }))
    } else {
      setTasks([task, ...tasks])
    }
    
    setIsCreateTaskOpen(false)
    setNewTask({
      title: "",
      description: "",
      priority: "MEDIUM",
      projectId: "",
      assigneeId: ""
    })
  }

  const updateTaskStatus = (taskId: string, status: Task["status"]) => {
    const updatedTasks = tasks.map(task => 
      task.id === taskId ? { ...task, status, completedAt: status === "COMPLETED" ? new Date().toISOString() : undefined } : task
    )
    setTasks(updatedTasks)
    
    // Send via WebSocket if connected
    if (socket && isConnected) {
      socket.send(JSON.stringify({
        type: 'task-update',
        taskId,
        status
      }))
    }
  }

  const handleAddComment = () => {
    if (!newComment.trim() || !activeTask) return
    
    const comment: Comment = {
      id: Date.now().toString(),
      content: newComment,
      createdAt: new Date().toISOString(),
      author: {
        id: user?.id || "1",
        name: user?.name || "You"
      }
    }
    
    setComments(prev => [comment, ...prev])
    setNewComment("")
    
    // Send via WebSocket if connected
    if (socket && isConnected) {
      socket.send(JSON.stringify({
        type: 'comment-added',
        taskId: activeTask.id,
        content: newComment
      }))
    }
  }

  const handleDeleteTask = (taskId: string) => {
    setTaskToDelete(taskId)
    setShowDeleteDialog(true)
  }

  const confirmDeleteTask = () => {
    if (!taskToDelete) return
    
    // Remove from local state
    setTasks(prev => prev.filter(task => task.id !== taskToDelete))
    
    // Send via WebSocket if connected
    if (socket && isConnected) {
      socket.send(JSON.stringify({
        type: 'task-deleted',
        taskId: taskToDelete
      }))
    }
    
    // Close task details if this task was open
    if (activeTask?.id === taskToDelete) {
      setActiveTask(null)
    }
    
    setShowDeleteDialog(false)
    setTaskToDelete(null)
  }

  const openTaskDetails = (task: Task) => {
    setActiveTask(task)
    setComments(task.comments || [])
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null // Will redirect to login
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-bold text-gray-900">TaskFlow</h1>
            <Badge variant="secondary" className={`${isConnected ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
              {isConnected ? 'Live' : 'Offline'}
            </Badge>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search tasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 w-64"
              />
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.avatar || "/placeholder.svg"} />
                  <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="hidden md:block">
                  <p className="text-sm font-medium text-gray-900">{user.name}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-gray-600 hover:text-gray-800 hover:bg-gray-100"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r border-gray-200 min-h-screen">
          <div className="p-6">
            <Button 
              onClick={() => setIsCreateTaskOpen(true)}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Task
            </Button>
          </div>
          
          <nav className="px-4">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
              Projects
            </h3>
            <ul className="space-y-1">
              {projects.map((project) => (
                <li key={project.id}>
                  <a
                    href="#"
                    className="flex items-center px-3 py-2 text-sm font-medium rounded-md text-gray-700 hover:bg-gray-100"
                  >
                    <div 
                      className="w-3 h-3 rounded-full mr-3" 
                      style={{ backgroundColor: project.color }}
                    />
                    <span className="flex-1">{project.name}</span>
                    <span className="text-xs text-gray-500">{project.taskCount}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6">
          <div className="mb-6">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h2>
            <p className="text-gray-600">Welcome back, {user.name}! Here's what's happening with your tasks.</p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
                <Circle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{tasks.length}</div>
                <p className="text-xs text-muted-foreground">+2 from last week</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">In Progress</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{tasks.filter(t => t.status === "IN_PROGRESS").length}</div>
                <p className="text-xs text-muted-foreground">Active tasks</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completed</CardTitle>
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{tasks.filter(t => t.status === "COMPLETED").length}</div>
                <p className="text-xs text-muted-foreground">This month</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Projects</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{projects.length}</div>
                <p className="text-xs text-muted-foreground">Active projects</p>
              </CardContent>
            </Card>
          </div>

          {/* Task Filters */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tasks</SelectItem>
                  <SelectItem value="TODO">To Do</SelectItem>
                  <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                  <SelectItem value="REVIEW">In Review</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Tasks List */}
          <div className="space-y-4">
            {filteredTasks.map((task) => (
              <Card key={task.id} className={`border-l-4 ${getPriorityColor(task.priority)} cursor-pointer hover:shadow-md transition-shadow`} onClick={() => openTaskDetails(task)}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{task.title}</h3>
                        <Badge className={getStatusColor(task.status)}>
                          {task.status.replace("_", " ")}
                        </Badge>
                        <Badge variant="outline">
                          {getPriorityText(task.priority)}
                        </Badge>
                        {task.project && (
                          <div className="flex items-center space-x-1">
                            <div 
                              className="w-2 h-2 rounded-full" 
                              style={{ backgroundColor: task.project.color }}
                            />
                            <span className="text-sm text-gray-600">{task.project.name}</span>
                          </div>
                        )}
                      </div>
                      
                      {task.description && (
                        <p className="text-gray-600 mb-3">{task.description}</p>
                      )}
                      
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        {task.dueDate && (
                          <div className="flex items-center space-x-1">
                            <Calendar className="h-4 w-4" />
                            <span>Due {new Date(task.dueDate).toLocaleDateString()}</span>
                          </div>
                        )}
                        
                        {task.assignee && (
                          <div className="flex items-center space-x-1">
                            <User className="h-4 w-4" />
                            <span>Assigned to {task.assignee.name}</span>
                          </div>
                        )}
                        
                        {task.creator && (
                          <div className="flex items-center space-x-1">
                            <span>Created by {task.creator.name}</span>
                          </div>
                        )}
                        
                        {task.comments && task.comments.length > 0 && (
                          <div className="flex items-center space-x-1">
                            <MessageSquare className="h-4 w-4" />
                            <span>{task.comments.length} comment{task.comments.length !== 1 ? 's' : ''}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 ml-4">
                      <Select 
                        value={task.status} 
                        onValueChange={(value) => updateTaskStatus(task.id, value as Task["status"])}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="TODO">To Do</SelectItem>
                          <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                          <SelectItem value="REVIEW">In Review</SelectItem>
                          <SelectItem value="COMPLETED">Completed</SelectItem>
                        </SelectContent>
                      </Select>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteTask(task.id)
                        }}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </main>
      </div>

      {/* Create Task Dialog */}
      <Dialog open={isCreateTaskOpen} onOpenChange={setIsCreateTaskOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Task</DialogTitle>
            <DialogDescription>
              Create a new task and assign it to a team member.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Task Title</Label>
              <Input
                id="title"
                value={newTask.title}
                onChange={(e) => setNewTask(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Enter task title..."
              />
            </div>
            
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={newTask.description}
                onChange={(e) => setNewTask(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter task description..."
                rows={3}
              />
            </div>
            
            <div>
              <Label htmlFor="priority">Priority</Label>
              <Select value={newTask.priority} onValueChange={(value) => setNewTask(prev => ({ ...prev, priority: value as Task["priority"] }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LOW">Low</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="HIGH">High</SelectItem>
                  <SelectItem value="URGENT">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="project">Project</Label>
              <Select value={newTask.projectId} onValueChange={(value) => setNewTask(prev => ({ ...prev, projectId: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a project" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsCreateTaskOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateTask}>
                Create Task
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Task Details Dialog */}
      {activeTask && (
        <Dialog open={!!activeTask} onOpenChange={() => setActiveTask(null)}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <h3 className="text-lg font-semibold">{activeTask.title}</h3>
                  <Badge className={getStatusColor(activeTask.status)}>
                    {activeTask.status.replace("_", " ")}
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteTask(activeTask.id)}
                  className="text-red-500 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </DialogTitle>
              <DialogDescription>
                {activeTask.project && (
                  <div className="flex items-center space-x-2 mt-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: activeTask.project.color }}
                    />
                    <span>{activeTask.project.name}</span>
                  </div>
                )}
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-6">
              <div>
                <h4 className="font-medium mb-2">Description</h4>
                <p className="text-gray-600">{activeTask.description || "No description provided"}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium mb-2">Priority</h4>
                  <Badge variant="outline">{getPriorityText(activeTask.priority)}</Badge>
                </div>
                
                <div>
                  <h4 className="font-medium mb-2">Assignee</h4>
                  <div className="flex items-center space-x-2">
                    {activeTask.assignee ? (
                      <>
                        <Avatar className="h-6 w-6">
                          <AvatarFallback>{activeTask.assignee.name?.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <span className="text-sm">{activeTask.assignee.name}</span>
                      </>
                    ) : (
                      <span className="text-gray-500">Unassigned</span>
                    )}
                  </div>
                </div>
                
                {activeTask.dueDate && (
                  <div>
                    <h4 className="font-medium mb-2">Due Date</h4>
                    <p className="text-sm text-gray-600">{new Date(activeTask.dueDate).toLocaleDateString()}</p>
                  </div>
                )}
                
                <div>
                  <h4 className="font-medium mb-2">Created By</h4>
                  <p className="text-sm text-gray-600">{activeTask.creator?.name}</p>
                </div>
              </div>
              
              <div>
                <h4 className="font-medium mb-4">Comments ({comments.length})</h4>
                <div className="space-y-4 max-h-60 overflow-y-auto">
                  {comments.length > 0 ? (
                    comments.map((comment) => (
                      <div key={comment.id} className="flex space-x-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback>{comment.author.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <span className="font-medium text-sm">{comment.author.name}</span>
                            <span className="text-xs text-gray-500">
                              {new Date(comment.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mt-1">{comment.content}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500 text-sm">No comments yet. Be the first to comment!</p>
                  )}
                </div>
                
                <div className="mt-4 flex space-x-2">
                  <Input
                    placeholder="Add a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleAddComment()}
                  />
                  <Button onClick={handleAddComment} disabled={!newComment.trim()}>
                    Send
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Task</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this task? This action cannot be undone and will remove all associated comments and data.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={confirmDeleteTask}
              disabled={!taskToDelete}
            >
              Delete Task
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}