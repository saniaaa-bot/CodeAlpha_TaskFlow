
import { Router } from 'express';
import Task from '../models/Task.js';
import Project from '../models/Project.js';
import auth from '../middleware/auth.js';

const router = Router();

router.use(auth);

async function accessibleProject(projectId, userId) {
  return Project.findOne({
    _id: projectId,
    members: userId
  });
}

// Get all tasks of a project
router.get('/project/:projectId', async (req, res, next) => {
  try {
    const project = await accessibleProject(
      req.params.projectId,
      req.user._id
    );

    if (!project) {
      return res.status(403).json({ message: 'Project access denied' });
    }

    const tasks = await Task.find({
      project: req.params.projectId
    })
      .populate('assignee', 'name email')
      .populate('comments.author', 'name')
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    next(error);
  }
});

// Create task
router.post('/', async (req, res, next) => {
  try {
    const { project, title, description, assignee, dueDate } = req.body;

    const p = await accessibleProject(project, req.user._id);

    if (!p) {
      return res.status(403).json({ message: 'Project access denied' });
    }

    if (!title?.trim()) {
      return res.status(400).json({ message: 'Task title is required' });
    }

    if (assignee && !p.members.some(id => id.equals(assignee))) {
      return res.status(400).json({
        message: 'Assignee must be a project member'
      });
    }

    const task = await Task.create({
      project,
      title,
      description,
      assignee: assignee || null,
      dueDate: dueDate || null
    });

    res.status(201).json(
      await task.populate('assignee', 'name email')
    );
  } catch (error) {
    next(error);
  }
});

// Update task
router.patch('/:id', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task || !await accessibleProject(task.project, req.user._id)) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const allowed = ['title', 'description', 'status', 'assignee', 'dueDate'];

    for (const key of allowed) {
      if (key in req.body) {
        task[key] = req.body[key] ||
          (key === 'assignee' || key === 'dueDate' ? null : req.body[key]);
      }
    }

    if (!['todo', 'inprogress', 'done'].includes(task.status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const p = await Project.findById(task.project);

    if (task.assignee && !p.members.some(id => id.equals(task.assignee))) {
      return res.status(400).json({
        message: 'Assignee must be a project member'
      });
    }

    await task.save();

    res.json(
      await task.populate('assignee', 'name email')
    );
  } catch (error) {
    next(error);
  }
});

// Delete task
router.delete('/:id', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task || !await accessibleProject(task.project, req.user._id)) {
      return res.status(404).json({ message: 'Task not found' });
    }

    await task.deleteOne();

    res.json({ message: 'Task deleted' });
  } catch (error) {
    next(error);
  }
});

// Add comment to task
router.post('/:id/comments', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task || !await accessibleProject(task.project, req.user._id)) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const body = req.body.body?.trim();

    if (!body) {
      return res.status(400).json({
        message: 'Comment cannot be empty'
      });
    }

    task.comments.push({
      author: req.user._id,
      body
    });

    await task.save();

    await task.populate('comments.author', 'name');

    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
});

export default router;