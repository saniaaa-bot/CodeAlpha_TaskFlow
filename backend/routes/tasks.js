
import { Router } from 'express';
import mongoose from 'mongoose';
import Task from '../models/Task.js';
import Project from '../models/Project.js';
import auth from '../middleware/auth.js';
const router = Router();
router.use(auth);

async function accessibleProject(projectId, userId) {
  return Project.findOne({ _id: projectId, members: userId });
}
router.get('/project/:projectId', async (req, res, next) => {
  try {
    if (!await accessibleProject(req.params.projectId, req.user._id)) return res.status(403).json({ message: 'Project access denied' });
    const tasks = await Task.find({ project: req.params.projectId }).populate('assignee', 'name email').populate('comments.author', 'name').sort({ createdAt: -1 });
    res.json(tasks);
  } catch (e) { next(e); }
});
router.post('/', async (req, res, next) => {
  try {
    const { project, title, description, assignee, dueDate } = req.body;
    const p = await accessibleProject(project, req.user._id);
    if (!p) return res.status(403).json({ message: 'Project access denied' });
    if (!title?.trim()) return res.status(400).json({ message: 'Task title is required' });
    if (assignee && !p.members.some(id => id.equals(assignee))) return res.status(400).json({ message: 'Assignee must be a project member' });
    const task = await Task.create({ project, title, description, assignee: assignee || null, dueDate: dueDate || null });
    res.status(201).json(await task.populate('assignee', 'name email'));
  } catch (e) { next(e); }
});
router.patch('/:id', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task || !await accessibleProject(task.project, req.user._id)) return res.status(404).json({ message: 'Task not found' });
    const allowed = ['title', 'description', 'status', 'assignee', 'dueDate'];
    for (const key of allowed) if (key in req.body) task[key] = req.body[key] || (key === 'assignee' || key === 'dueDate' ? null : req.body[key]);
    if (!['todo', 'inprogress', 'done'].includes(task.status)) return res.status(400).json({ message: 'Invalid status' });
    const p = await Project.findById(task.project);
    if (task.assignee && !p.members.some(id => id.equals(task.assignee))) return res.status(400).json({ message: 'Assignee must be a project member' });
    await task.save();
    res.json(await task.populate('assignee', 'name email'));
  } catch (e) { next(e); }
});
router.delete('/:id', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task || !await accessibleProject(task.project, req.user._id)) return res.status(404).json({ message: 'Task not found' });
    await task.deleteOne();
    res.json({ message: 'Task deleted' });
  } catch (e) { next(e); }
});
router.post('/:id/comments', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task || !await accessibleProject(task.project, req.user._id)) return res.status(404).json({ message: 'Task not found' });
    if (!req.body.body?.trim()) return res.status(400).json({ message: 'Comment cannot be empty' });
    task.comments.push({ author: req.user._id, body: req.body.body });
    await task.save();
    res.json(await task.populate('comments.author', 'name'));
  } catch (e) { next(e); }
});
export default router;
