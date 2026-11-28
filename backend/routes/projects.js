
import { Router } from 'express';
import Project from '../models/Project.js';
import User from '../models/User.js';
import auth from '../middleware/auth.js';
const router = Router();
router.use(auth);

router.get('/', async (req, res, next) => {
  try {
    const projects = await Project.find({ members: req.user._id }).populate('owner', 'name email').populate('members', 'name email').sort({ updatedAt: -1 });
    res.json(projects);
  } catch (e) { next(e); }
});
router.post('/', async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'Project name is required' });
    const project = await Project.create({ name, description, owner: req.user._id, members: [req.user._id] });
    res.status(201).json(await project.populate('owner members', 'name email'));
  } catch (e) { next(e); }
});
router.get('/:id', async (req, res, next) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, members: req.user._id }).populate('owner', 'name email').populate('members', 'name email');
    if (!project) return res.status(404).json({ message: 'Project not found' });
    res.json(project);
  } catch (e) { next(e); }
});
router.post('/:id/members', async (req, res, next) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, owner: req.user._id });
    if (!project) return res.status(404).json({ message: 'Project not found or you are not the owner' });
    const member = await User.findOne({ email: (req.body.email || '').toLowerCase() });
    if (!member) return res.status(404).json({ message: 'No user found with that email. They must register first.' });
    if (!project.members.some(id => id.equals(member._id))) project.members.push(member._id);
    await project.save();
    res.json(await project.populate('owner members', 'name email'));
  } catch (e) { next(e); }
});
export default router;
