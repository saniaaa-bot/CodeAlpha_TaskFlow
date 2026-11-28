
import React, { useEffect, useState } from 'react';
import api from './api';

const columns = [
  { id: 'todo', title: 'To Do' },
  { id: 'inprogress', title: 'In Progress' },
  { id: 'done', title: 'Done' }
];

function App() {
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem('taskflow_user') || 'null')
  );
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [projects, setProjects] = useState([]);
  const [active, setActive] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [message, setMessage] = useState('');
  const [projectForm, setProjectForm] = useState({ name: '', description: '' });
  const [taskForm, setTaskForm] = useState({ title: '', description: '', assignee: '', dueDate: '' });
  const [memberEmail, setMemberEmail] = useState('');
  const [commentDrafts, setCommentDrafts] = useState({});
  const [commentLoading, setCommentLoading] = useState({});
  const [showProject, setShowProject] = useState(false);
  const [showTask, setShowTask] = useState(false);

  const notify = msg => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  };

  const loadProjects = async () => {
    const { data } = await api.get('/projects');
    setProjects(data);
    if (!active && data.length) setActive(data[0]);
  };

  const loadTasks = async project => {
    if (!project) return;
    const { data } = await api.get(`/tasks/project/${project._id}`);
    setTasks(data);
  };

  useEffect(() => {
    if (user) {
      loadProjects().catch(e =>
        notify(e.response?.data?.message || 'Could not load projects')
      );
    }
  }, [user]);

  useEffect(() => {
    if (active) {
      loadTasks(active).catch(e =>
        notify(e.response?.data?.message || 'Could not load tasks')
      );
    }
  }, [active?._id]);

  const submitAuth = async e => {
    e.preventDefault();
    try {
      const { data } = await api.post(`/auth/${authMode}`, authForm);
      localStorage.setItem('taskflow_token', data.token);
      localStorage.setItem('taskflow_user', JSON.stringify(data.user));
      setUser(data.user);
      notify('Welcome to TaskFlow!');
    } catch (e) {
      notify(e.response?.data?.message || 'Authentication failed');
    }
  };

  const logout = () => {
    localStorage.removeItem('taskflow_token');
    localStorage.removeItem('taskflow_user');
    setUser(null);
    setProjects([]);
    setActive(null);
    setTasks([]);
  };

  const createProject = async e => {
    e.preventDefault();
    try {
      const { data } = await api.post('/projects', projectForm);
      setProjects([data, ...projects]);
      setActive(data);
      setProjectForm({ name: '', description: '' });
      setShowProject(false);
      notify('Project created');
    } catch (e) {
      notify(e.response?.data?.message || 'Could not create project');
    }
  };

  const createTask = async e => {
    e.preventDefault();
    try {
      await api.post('/tasks', {
        ...taskForm,
        project: active._id,
        assignee: taskForm.assignee || null,
        dueDate: taskForm.dueDate || null
      });
      await loadTasks(active);
      setTaskForm({ title: '', description: '', assignee: '', dueDate: '' });
      setShowTask(false);
      notify('Task created');
    } catch (e) {
      notify(e.response?.data?.message || 'Could not create task');
    }
  };

  const moveTask = async (task, status) => {
    try {
      await api.patch(`/tasks/${task._id}`, { status });
      await loadTasks(active);
    } catch (e) {
      notify(e.response?.data?.message || 'Update failed');
    }
  };

  const deleteTask = async id => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      await loadTasks(active);
      notify('Task deleted');
    } catch (e) {
      notify('Could not delete task');
    }
  };

  const addMember = async e => {
    e.preventDefault();
    try {
      const { data } = await api.post(
        `/projects/${active._id}/members`,
        { email: memberEmail }
      );
      setActive(data);
      setProjects(projects.map(p => p._id === data._id ? data : p));
      setMemberEmail('');
      notify('Member added');
    } catch (e) {
      notify(e.response?.data?.message || 'Could not add member');
    }
  };

  const addComment = async task => {
    const body = (commentDrafts[task._id] || '').trim();

    if (!body) {
      notify('Please write a comment first');
      return;
    }

    if (commentLoading[task._id]) return;

    setCommentLoading(prev => ({ ...prev, [task._id]: true }));

    try {
      await api.post(`/tasks/${task._id}/comments`, { body });

      setCommentDrafts(prev => ({
        ...prev,
        [task._id]: ''
      }));

      await loadTasks(active);
      notify('Comment added successfully!');
    } catch (e) {
      notify(e.response?.data?.message || 'Could not add comment');
    } finally {
      setCommentLoading(prev => ({
        ...prev,
        [task._id]: false
      }));
    }
  };

  if (!user) {
    return (
      <main className="auth-wrap">
        <section className="auth-card">
          <div className="brand-mark">T</div>
          <p className="eyebrow">TEAM WORKSPACE</p>
          <h1>Make teamwork<br /><span>flow better.</span></h1>
          <p className="muted">
            Plan projects, assign tasks and keep every conversation in one place.
          </p>

          <form onSubmit={submitAuth}>
            {authMode === 'register' && (
              <input
                placeholder="Your name"
                required
                value={authForm.name}
                onChange={e => setAuthForm({ ...authForm, name: e.target.value })}
              />
            )}

            <input
              type="email"
              placeholder="Email address"
              required
              value={authForm.email}
              onChange={e => setAuthForm({ ...authForm, email: e.target.value })}
            />

            <input
              type="password"
              placeholder="Password (min. 6 characters)"
              required
              value={authForm.password}
              onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
            />

            <button className="primary full">
              {authMode === 'login' ? 'Log in' : 'Create account'}
            </button>
          </form>

          <p className="switch">
            {authMode === 'login' ? 'New to TaskFlow?' : 'Already have an account?'}
            <button
              type="button"
              className="link"
              onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
            >
              {authMode === 'login' ? 'Create account' : 'Log in'}
            </button>
          </p>

          {message && <div className="toast">{message}</div>}
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="logo">
          <span className="brand-mark small">T</span>
          <b>taskflow</b>
        </div>

        <div className="side-label">WORKSPACE</div>
        <button className="side-item selected">▦ <span>Projects</span></button>

        <div className="side-label project-label">
          YOUR PROJECTS
          <button onClick={() => setShowProject(true)}>＋</button>
        </div>

        <div className="project-list">
          {projects.map(p => (
            <button
              key={p._id}
              className={`project-link ${active?._id === p._id ? 'active' : ''}`}
              onClick={() => setActive(p)}
            >
              <i>{p.name.slice(0, 1).toUpperCase()}</i>
              {p.name}
            </button>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="avatar">{user.name?.slice(0, 1).toUpperCase()}</div>
          <div className="user-meta">
            <b>{user.name}</b>
            <small>{user.email}</small>
          </div>
          <button className="logout" onClick={logout}>↗</button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">YOUR WORKSPACE / PROJECTS</p>
            <h2>{active?.name || 'Your projects'}</h2>
          </div>

          <div className="top-actions">
            <span className="online-dot"></span>
            <span className="muted">Workspace active</span>
            <button className="primary" onClick={() => setShowTask(true)} disabled={!active}>
              ＋ Add task
            </button>
          </div>
        </header>

        {!active ? (
          <section className="empty">
            <div className="empty-icon">▦</div>
            <h2>Start with your first project</h2>
            <p>Create a project to organize tasks and collaborate with your team.</p>
            <button className="primary" onClick={() => setShowProject(true)}>
              ＋ Create project
            </button>
          </section>
        ) : (
          <>
            <section className="project-info">
              <div>
                <p>{active.description || 'Keep your team aligned and work moving forward.'}</p>
                <div className="members">
                  <div className="avatar-stack">
                    {active.members?.slice(0, 4).map(m => (
                      <span key={m._id} title={m.name}>
                        {m.name.slice(0, 1).toUpperCase()}
                      </span>
                    ))}
                  </div>
                  <small>{active.members?.length || 1} team member(s)</small>
                </div>
              </div>

              <form className="invite" onSubmit={addMember}>
                <input
                  type="email"
                  placeholder="Invite by registered email"
                  value={memberEmail}
                  onChange={e => setMemberEmail(e.target.value)}
                  required
                />
                <button className="outline">Invite</button>
              </form>
            </section>

            <section className="stats">
              <div><small>TOTAL TASKS</small><b>{tasks.length}</b></div>
              <div><small>IN PROGRESS</small><b>{tasks.filter(t => t.status === 'inprogress').length}</b></div>
              <div><small>COMPLETED</small><b>{tasks.filter(t => t.status === 'done').length}</b></div>
            </section>

            <section className="board">
              {columns.map(col => (
                <div className="column" key={col.id}>
                  <div className="column-head">
                    <span className={`status-dot ${col.id}`}></span>
                    <b>{col.title}</b>
                    <span className="count">
                      {tasks.filter(t => t.status === col.id).length}
                    </span>
                  </div>

                  <div className="task-list">
                    {tasks.filter(t => t.status === col.id).map(task => (
                      <article className="task-card" key={task._id}>
                        <div className="task-top">
                          <span className="task-tag">{active.name}</span>
                          <button className="more" onClick={() => deleteTask(task._id)}>×</button>
                        </div>

                        <h3>{task.title}</h3>
                        {task.description && <p>{task.description}</p>}

                        <div className="task-meta">
                          <span>♙ {task.assignee?.name || 'Unassigned'}</span>
                          {task.dueDate && (
                            <span>◷ {new Date(task.dueDate).toLocaleDateString()}</span>
                          )}
                        </div>

                        <div className="comments">
                          <div className="comments-heading">
                            Comments ({task.comments?.length || 0})
                          </div>

                          {task.comments?.length ? (
                            task.comments.map(c => (
                              <div className="comment-item" key={c._id}>
                                <b>{c.author?.name || 'Member'}</b>
                                <p>{c.body}</p>
                              </div>
                            ))
                          ) : (
                            <p className="no-comments">No comments yet. Start the conversation!</p>
                          )}
                        </div>

                        <div className="comment-form">
                          <input
                            type="text"
                            placeholder="Write a comment..."
                            value={commentDrafts[task._id] || ''}
                            onChange={e =>
                              setCommentDrafts(prev => ({
                                ...prev,
                                [task._id]: e.target.value
                              }))
                            }
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addComment(task);
                              }
                            }}
                          />

                          <button
                            type="button"
                            disabled={commentLoading[task._id]}
                            onClick={() => addComment(task)}
                            title="Send comment"
                          >
                            {commentLoading[task._id] ? '...' : '➤'}
                          </button>
                        </div>

                        <div className="task-footer">
                          <select
                            value={task.status}
                            onChange={e => moveTask(task, e.target.value)}
                          >
                            <option value="todo">Move: To Do</option>
                            <option value="inprogress">Move: In Progress</option>
                            <option value="done">Move: Done</option>
                          </select>
                          <small>{task.comments?.length || 0} comments</small>
                        </div>
                      </article>
                    ))}
                  </div>

                  <button className="add-task-inline" onClick={() => setShowTask(true)}>
                    ＋ Add a task
                  </button>
                </div>
              ))}
            </section>
          </>
        )}
      </main>

      {showProject && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={createProject}>
            <button type="button" className="modal-close" onClick={() => setShowProject(false)}>×</button>
            <p className="eyebrow">NEW WORKSPACE</p>
            <h2>Create a project</h2>
            <label>Project name</label>
            <input
              required
              value={projectForm.name}
              onChange={e => setProjectForm({ ...projectForm, name: e.target.value })}
              placeholder="e.g. Website redesign"
            />
            <label>Description</label>
            <textarea
              value={projectForm.description}
              onChange={e => setProjectForm({ ...projectForm, description: e.target.value })}
              placeholder="What is this project about?"
            />
            <button className="primary full">Create project</button>
          </form>
        </div>
      )}

      {showTask && active && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={createTask}>
            <button type="button" className="modal-close" onClick={() => setShowTask(false)}>×</button>
            <p className="eyebrow">TASK DETAILS</p>
            <h2>Add a task</h2>
            <label>Task title</label>
            <input
              required
              value={taskForm.title}
              onChange={e => setTaskForm({ ...taskForm, title: e.target.value })}
              placeholder="e.g. Design landing page"
            />
            <label>Description</label>
            <textarea
              value={taskForm.description}
              onChange={e => setTaskForm({ ...taskForm, description: e.target.value })}
              placeholder="Add task details..."
            />
            <label>Assign to</label>
            <select
              value={taskForm.assignee}
              onChange={e => setTaskForm({ ...taskForm, assignee: e.target.value })}
            >
              <option value="">Unassigned</option>
              {active.members?.map(m => (
                <option key={m._id} value={m._id}>{m.name}</option>
              ))}
            </select>
            <label>Due date</label>
            <input
              type="date"
              value={taskForm.dueDate}
              onChange={e => setTaskForm({ ...taskForm, dueDate: e.target.value })}
            />
            <button className="primary full">Save task</button>
          </form>
        </div>
      )}

      {message && <div className="toast">{message}</div>}
    </div>
  );
}

export default App;
