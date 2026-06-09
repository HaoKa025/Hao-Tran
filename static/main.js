let currentUser = null;
let currentProject = null;
let projectsList = [];
let projectDataMap = {};
let misDataMap = {};
let dimDataMap = {};
let funcDataMap = {};

function isAdminUser() {
    return currentUser && currentUser.role === 'admin';
}

// Render annotation rectangles as SVG overlay on thumbnail images
function renderAnnotationOverlay(annotationsStr) {
    if (!annotationsStr) return '';
    try {
        const rects = JSON.parse(annotationsStr);
        if (!rects || rects.length === 0) return '';
        let svgRects = rects.map(r =>
            `<rect x="${r.x}%" y="${r.y}%" width="${r.w}%" height="${r.h}%" fill="none" stroke="#ff0000" stroke-width="1"/>`
        ).join('');
        return `<svg style="position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;" preserveAspectRatio="none">${svgRects}</svg>`;
    } catch (e) {
        return '';
    }
}

window.toggleMenu = function (groupId) {
    const group = document.getElementById(groupId);
    const isOpen = group.classList.contains('open');

    if (isOpen) {
        group.classList.remove('open');
    } else {
        group.classList.add('open');
    }
};

window.showSection = function (sectionId, element = null) {
    // Hide all sections
    document.querySelectorAll('main section').forEach(sec => sec.style.display = 'none');

    const targetSection = document.getElementById('sec-' + sectionId);
    if (targetSection) {
        targetSection.style.display = 'block';
    }

    // Handle menu highlighting
    if (element) {
        document.querySelectorAll('.submenu-item, .menu-group-single .menu-header').forEach(item => item.classList.remove('active'));
        if (element.classList.contains('menu-header')) {
            element.classList.add('active');
        } else {
            element.classList.add('active');
        }

        document.querySelectorAll('.menu-group, .menu-group-single').forEach(g => g.classList.remove('active-group'));
        const groupParent = element.closest('.menu-group') || element.closest('.menu-group-single');
        if (groupParent) groupParent.classList.add('active-group');
    }
};

window.openModal = function (modalId, itemId = null) {
    if (!isAdminUser() && ['modal-mis', 'modal-dim', 'modal-func', 'modal-project-form'].includes(modalId)) {
        alert('Chỉ tài khoản admin mới được phép chỉnh sửa dữ liệu.');
        return;
    }

    document.getElementById(modalId).style.display = 'flex';

    if (modalId === 'modal-project-form') {
        const form = document.getElementById('form-project-form');
        form.reset();
        document.getElementById('project-id').value = '';
        document.getElementById('project-form-title').textContent = 'Thêm dự án mới';

        if (itemId && projectDataMap[itemId]) {
            document.getElementById('project-form-title').textContent = 'Sửa thông tin dự án';
            const data = projectDataMap[itemId];
            document.getElementById('project-id').value = data.id;
            document.getElementById('project-name-input').value = data.name;
            document.getElementById('project-desc-input').value = data.description || '';
        }
    } else if (modalId === 'modal-mis') {
        const form = document.getElementById('form-mis');
        form.reset();
        document.getElementById('mis_id').value = '';
        document.getElementById('mis-modal-title').textContent = 'Thêm dữ liệu MIS';
        resetDropzone('ok');
        resetDropzone('ng');
        if (typeof resetAnnotations === 'function') resetAnnotations();

        if (itemId && misDataMap[itemId]) {
            document.getElementById('mis-modal-title').textContent = 'Sửa dữ liệu MIS';
            const data = misDataMap[itemId];
            document.getElementById('mis_id').value = data.id;
            document.getElementById('mis_no').value = data.item_no || '';
            document.getElementById('mis_defect').value = data.defect_mode || '';
            document.getElementById('mis_ers').value = data.ers_spec || '';
            document.getElementById('mis_avi').value = data.avi_spec || '';
            document.getElementById('mis_method').value = data.method || '';
            document.getElementById('mis_lighting').value = data.lighting_intensity || '';

            if (data.image_ok_path) {
                document.getElementById('preview_ok').src = data.image_ok_path;
                document.getElementById('preview_ok').style.display = 'block';
                document.getElementById('text_ok').textContent = 'Click hoặc kéo thả ảnh mới vào đây để thay đổi';
                initAnnotations('ok', data.image_ok_path, data.annotations_ok);
            }
            if (data.image_ng_path) {
                document.getElementById('preview_ng').src = data.image_ng_path;
                document.getElementById('preview_ng').style.display = 'block';
                document.getElementById('text_ng').textContent = 'Click hoặc kéo thả ảnh mới vào đây để thay đổi';
                initAnnotations('ng', data.image_ng_path, data.annotations_ng);
            }
            document.getElementById('mis_note').value = data.note || '';
        }
    } else if (modalId === 'modal-dim') {
        const form = document.getElementById('form-dim');
        form.reset();
        document.getElementById('dim_id').value = '';
        document.getElementById('dim-modal-title').textContent = 'Thêm dữ liệu Dimension';

        if (itemId && dimDataMap[itemId]) {
            document.getElementById('dim-modal-title').textContent = 'Sửa dữ liệu Dimension';
            const data = dimDataMap[itemId];
            document.getElementById('dim_id').value = data.id;
            document.getElementById('dim_spc').value = data.spc || '';
            document.getElementById('dim_fai').value = data.fai_no || '';
            document.getElementById('dim_desc').value = data.description || '';
            document.getElementById('dim_target_cpk').value = data.target_cpk || '';
            document.getElementById('dim_type').value = data.dimension_type || '';
            document.getElementById('dim_nominal').value = data.nominal || '';
            document.getElementById('dim_method').value = data.inspection_method || '';
            document.getElementById('dim_tol_plus').value = data.tol_plus || '';
            document.getElementById('dim_tol_minus').value = data.tol_minus || '';
            document.getElementById('dim_usl').value = data.usl || '';
            document.getElementById('dim_lsl').value = data.lsl || '';
            document.getElementById('dim_note').value = data.note || '';
        }
    } else if (modalId === 'modal-func') {
        const form = document.getElementById('form-func');
        form.reset();
        document.getElementById('func_id').value = '';
        document.getElementById('func-modal-title').textContent = 'Thêm dữ liệu Function';

        if (itemId && funcDataMap[itemId]) {
            document.getElementById('func-modal-title').textContent = 'Sửa dữ liệu Function';
            const data = funcDataMap[itemId];
            document.getElementById('func_id').value = data.id;
            document.getElementById('func_no').value = data.item_no || '';
            document.getElementById('func_desc').value = data.description || '';
            document.getElementById('func_target_cpk').value = data.target_cpk || '';
            document.getElementById('func_nominal').value = data.nominal || '';
            document.getElementById('func_tol_plus').value = data.tol_plus || '';
            document.getElementById('func_tol_minus').value = data.tol_minus || '';
            document.getElementById('func_method').value = data.inspection_method || '';
            document.getElementById('func_usl').value = data.usl || '';
            document.getElementById('func_lsl').value = data.lsl || '';
            document.getElementById('func_note').value = data.note || '';
        }
    }
};

window.closeModal = function (id) {
    document.getElementById(id).style.display = 'none';
};

window.deleteItem = async function (type, id) {
    if (!isAdminUser()) {
        alert('Chỉ tài khoản admin mới được phép xóa dữ liệu.');
        return;
    }

    if (!confirm('Bạn có chắc muốn xóa lỗi này không? Thao tác này không thể hoàn tác.')) return;

    let url = '';
    if (type === 'mis') url = `/api/admin/cosmetic/mis/${id}`;
    else if (type === 'dim') url = `/api/admin/dimension/${id}`;
    else if (type === 'func') url = `/api/admin/function/${id}`;

    try {
        const res = await fetch(url, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` }
        });

        if (res.ok) {
            if (type === 'mis') loadMIS();
            else if (type === 'dim') loadDimension();
            else if (type === 'func') loadFunction();
        } else {
            const data = await res.json();
            alert(data.detail || 'Lỗi khi xóa dữ liệu');
        }
    } catch (e) {
        alert('Lỗi kết nối máy chủ');
    }
};

function resetDropzone(type) {
    document.getElementById(`preview_${type}`).src = '';
    document.getElementById(`preview_${type}`).style.display = 'none';
    document.getElementById(`text_${type}`).textContent = 'Click hoặc kéo thả ảnh mới vào đây';
    document.getElementById(`mis_img_${type}`).value = '';
}

function setupDropzone(type) {
    const dropzone = document.getElementById(`dropzone_${type}`);
    const input = document.getElementById(`mis_img_${type}`);
    const preview = document.getElementById(`preview_${type}`);
    const text = document.getElementById(`text_${type}`);

    dropzone.addEventListener('click', () => input.click());

    input.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    });

    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = '#3b82f6';
        dropzone.style.backgroundColor = '#eff6ff';
    });

    dropzone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = '#cbd5e1';
        dropzone.style.backgroundColor = '#f8fafc';
    });

    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = '#cbd5e1';
        dropzone.style.backgroundColor = '#f8fafc';

        if (e.dataTransfer.files.length > 0) {
            const file = e.dataTransfer.files[0];
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(file);
            input.files = dataTransfer.files;
            handleFile(file);
        }
    });

    function handleFile(file) {
        if (!file.type.startsWith('image/')) {
            alert('Vui lòng chọn file hình ảnh');
            return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
            preview.src = e.target.result;
            preview.style.display = 'block';
            text.textContent = file.name;
        };
        reader.readAsDataURL(file);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // Dropzone setup
    setupDropzone('ok');
    setupDropzone('ng');

    const authWrapper = document.getElementById('authWrapper');
    const dashboardWrapper = document.getElementById('dashboardWrapper');
    const authForm = document.getElementById('authForm');
    const authTitleMain = document.getElementById('authTitleMain');
    const authSubtitle = document.getElementById('authSubtitle');
    const submitAuthBtn = document.getElementById('submitAuthBtn');
    const authError = document.getElementById('authError');
    const toggleAuthBtn = document.getElementById('toggleAuthBtn');
    const authSwitchText = document.getElementById('authSwitchText');
    const logoutBtnHeader = document.getElementById('logoutBtnHeader');

    let isLoginMode = true;

    if (localStorage.getItem('access_token')) {
        initDashboard();
    } else {
        showAuth();
    }

    if (toggleAuthBtn) {
        toggleAuthBtn.addEventListener('click', (e) => {
            e.preventDefault();
            isLoginMode = !isLoginMode;
            if (isLoginMode) {
                authSubtitle.textContent = "Đăng nhập để quản trị hệ thống.";
                submitAuthBtn.innerHTML = '<span>Đăng nhập hệ thống</span> <i class="fa-solid fa-chevron-right"></i>';
                authSwitchText.textContent = "Chưa có tài khoản?";
                toggleAuthBtn.textContent = "Đăng ký ngay";
            } else {
                authSubtitle.textContent = "Đăng ký để sử dụng hệ thống.";
                submitAuthBtn.innerHTML = '<span>Đăng ký tài khoản</span> <i class="fa-solid fa-chevron-right"></i>';
                authSwitchText.textContent = "Đã có tài khoản?";
                toggleAuthBtn.textContent = "Đăng nhập";
            }
            authError.textContent = "";
        });
    }

    if (authForm) {
        authForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            authError.textContent = "";
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;

            try {
                if (isLoginMode) {
                    const formData = new URLSearchParams();
                    formData.append('username', username);
                    formData.append('password', password);

                    const response = await fetch('/api/login', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: formData
                    });

                    const data = await response.json();
                    if (response.ok) {
                        localStorage.setItem('access_token', data.access_token);
                        initDashboard();
                    } else {
                        authError.textContent = data.detail || "Đăng nhập thất bại!";
                    }
                } else {
                    const response = await fetch('/api/register', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ username, password })
                    });

                    const data = await response.json();
                    if (response.ok) {
                        alert("Đăng ký thành công! Vui lòng đăng nhập.");
                        if (!isLoginMode) toggleAuthBtn.click();
                    } else {
                        authError.textContent = data.detail || "Đăng ký thất bại!";
                    }
                }
            } catch (error) {
                authError.textContent = "Lỗi kết nối máy chủ!";
            }
        });
    }

    if (logoutBtnHeader) {
        logoutBtnHeader.addEventListener('click', () => {
            localStorage.removeItem('access_token');
            currentUser = null;
            showAuth();
        });
    }

    async function initDashboard() {
        const token = localStorage.getItem('access_token');
        try {
            const res = await fetch('/api/me', { headers: { 'Authorization': `Bearer ${token}` } });
            if (!res.ok) throw new Error("Invalid token");
            currentUser = await res.json();

            // Cập nhật trạng thái hiển thị các phần tử Admin
            updateAdminUI();

            authWrapper.style.display = 'none';
            dashboardWrapper.style.display = 'block';

            // Set initial view
            const defaultLink = document.querySelector('.submenu-item');
            if (defaultLink) {
                const sectionId = defaultLink.getAttribute('onclick').match(/'([^']+)'/)[1];
                showSection(sectionId, defaultLink);
                // Open the group containing the default section
                const group = defaultLink.closest('.menu-group');
                if (group) group.classList.add('open');
            } else {
                showSection('cosmetic-mis');
            }

            loadMenu();
            await loadProjects(); // Load projects from DB
            loadMIS();
            loadDimension();
            loadFunction();
            if (currentUser.role === 'admin') {
                loadUsers();
                loadProjectsTable();
            }
        } catch (e) {
            localStorage.removeItem('access_token');
            showAuth();
        }
    }

    function updateAdminUI() {
        const isAdmin = isAdminUser();
        document.querySelectorAll('.admin-only').forEach(el => {
            if (el.tagName === 'TH' || el.tagName === 'TD') {
                el.style.display = isAdmin ? 'table-cell' : 'none';
            } else {
                el.style.display = isAdmin ? 'inline-block' : 'none';
            }
        });
    }

    async function loadProjects(selectProjectId = null) {
        try {
            const res = await fetch('/api/projects', { headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` } });
            if (!res.ok) return;
            projectsList = await res.json();

            const projectSelect = document.getElementById('project-select');
            if (projectSelect) {
                projectSelect.innerHTML = '';
                projectsList.forEach(p => {
                    const opt = document.createElement('option');
                    opt.value = p.id;
                    opt.textContent = p.name;
                    projectSelect.appendChild(opt);
                });
                const othersOpt = document.createElement('option');
                othersOpt.value = 'others';
                othersOpt.disabled = true;
                othersOpt.textContent = '--- Dự án khác ---';
                projectSelect.appendChild(othersOpt);

                // Set initial project or keep selected
                if (projectsList.length > 0) {
                    if (selectProjectId) {
                        currentProject = projectsList.find(p => p.id == selectProjectId) || projectsList[0];
                    } else if (!currentProject) {
                        currentProject = projectsList[0];
                    } else {
                        // Refresh currentProject from list
                        currentProject = projectsList.find(p => p.id == currentProject.id) || projectsList[0];
                    }
                    projectSelect.value = currentProject.id;
                    updateProjectUI();
                }
            }
        } catch (e) {
            console.error("Error loading projects:", e);
        }
    }

    function updateProjectUI() {
        if (!currentProject) return;
        const nameInput = document.getElementById('project-name');
        const descInput = document.getElementById('project-desc');
        if (nameInput) nameInput.value = currentProject.name;
        if (descInput) descInput.value = currentProject.description || '';
    }

    // Handle project selection change
    const projectSelect = document.getElementById('project-select');
    if (projectSelect) {
        projectSelect.addEventListener('change', (e) => {
            const id = e.target.value;
            const project = projectsList.find(p => p.id == id);
            if (project) {
                currentProject = project;
                updateProjectUI();
                loadMIS();
                loadDimension();
                loadFunction();
            }
        });
    }

    function showAuth() {
        authWrapper.style.display = 'flex';
        dashboardWrapper.style.display = 'none';
        if (authForm) authForm.reset();
    }

    async function loadMenu() {
        try {
            const res = await fetch('/api/menu', {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` }
            });
            if (!res.ok) return;
            const menuData = await res.json();

            const mainMenuList = document.getElementById('main-menu-list');
            const footerMenuList = document.getElementById('footer-menu-list');
            if (mainMenuList) mainMenuList.innerHTML = '';
            if (footerMenuList) footerMenuList.innerHTML = '';

            menuData.forEach(group => {
                const li = document.createElement('li');
                const isFooter = group.group === 'Settings';

                if (group.is_single) {
                    li.className = 'menu-group-single';
                    li.innerHTML = `
                        <div class="menu-header" onclick="showSection('${group.id}', this)">
                            <div class="menu-title">
                                <i class="${group.icon} icon-main"></i>
                                <span>${group.title}</span>
                            </div>
                        </div>
                    `;
                } else {
                    li.className = 'menu-group';
                    li.id = group.id;

                    let submenuHtml = group.items.map(item => `
                        <li>
                            <a href="#" onclick="showSection('${item.id}', this)" class="submenu-item">
                                <i class="${item.icon} icon-sub"></i>
                                <span>${item.title}</span>
                            </a>
                        </li>
                    `).join('');

                    li.innerHTML = `
                        <div class="menu-header" onclick="toggleMenu('${group.id}')">
                            <div class="menu-title">
                                <i class="${group.icon} icon-main"></i>
                                <span>${group.group}</span>
                            </div>
                            <i class="fa-solid fa-chevron-right chevron"></i>
                        </div>
                        <ul class="submenu">
                            ${submenuHtml}
                        </ul>
                    `;
                }

                if (isFooter && footerMenuList) {
                    footerMenuList.appendChild(li);
                } else if (mainMenuList) {
                    mainMenuList.appendChild(li);
                }
            });
        } catch (e) {
            console.error("Error loading menu:", e);
        }
    }

    async function loadMIS() {
        const tbody = document.getElementById('tbody-mis');
        if (!currentProject) return;
        try {
            const res = await fetch(`/api/data/cosmetic/mis?project_id=${currentProject.id}`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` } });
            if (!res.ok) throw new Error();
            const data = await res.json();

            misDataMap = {};
            tbody.innerHTML = '';

            let colSpan = currentUser && currentUser.role === 'admin' ? 10 : 9;
            if (data.length === 0) tbody.innerHTML = `<tr><td colspan="${colSpan}" style="text-align:center;padding:1rem;">No data</td></tr>`;

            data.forEach((item, index) => {
                misDataMap[item.id] = item;

                // Image OK with annotation overlay + link to full image
                let imgOk = '-';
                if (item.image_ok_path) {
                    const annotOk = renderAnnotationOverlay(item.annotations_ok);
                    imgOk = `<div style="position:relative;display:inline-block;">
                        <a href="${item.image_ok_path}" target="_blank"><img src="${item.image_ok_path}" style="height:80px; max-width:150px; object-fit:contain; border-radius:4px;"></a>
                        ${annotOk}
                    </div>`;
                }

                // Image NG with annotation overlay + link to full image
                let imgNg = '-';
                if (item.image_ng_path) {
                    const annotNg = renderAnnotationOverlay(item.annotations_ng);
                    imgNg = `<div style="position:relative;display:inline-block;">
                        <a href="${item.image_ng_path}" target="_blank"><img src="${item.image_ng_path}" style="height:80px; max-width:150px; object-fit:contain; border-radius:4px;"></a>
                        ${annotNg}
                    </div>`;
                }

                let actionTd = '';
                if (currentUser && currentUser.role === 'admin') {
                    actionTd = `<td class="admin-only" style="padding:0.75rem; border-bottom:1px solid #eee; display:flex; gap:0.5rem;">
                        <button class="btn" style="padding: 0.3rem 0.6rem; font-size: 0.85rem;" onclick="openModal('modal-mis', ${item.id})"><i class="fa-solid fa-pen-to-square"></i> Sửa</button>
                        <button class="btn" style="padding: 0.3rem 0.6rem; font-size: 0.85rem; background-color: #fee2e2; color: #dc2626;" onclick="deleteItem('mis', ${item.id})"><i class="fa-solid fa-trash"></i> Xóa</button>
                    </td>`;
                }

                const noDisplay = item.item_no || (index + 1);

                tbody.innerHTML += `
                    <tr>
                        <td style="padding:0.75rem; border-bottom:1px solid #eee;">${noDisplay}</td>
                        <td style="padding:0.75rem; border-bottom:1px solid #eee;">${item.defect_mode}</td>
                        <td style="padding:0.75rem; border-bottom:1px solid #eee;">${imgOk}</td>
                        <td style="padding:0.75rem; border-bottom:1px solid #eee;">${imgNg}</td>
                        <td style="padding:0.75rem; border-bottom:1px solid #eee;">${item.ers_spec || '-'}</td>
                        <td style="padding:0.75rem; border-bottom:1px solid #eee;">${item.avi_spec || '-'}</td>
                        <td style="padding:0.75rem; border-bottom:1px solid #eee;">${item.method || '-'}</td>
                        <td style="padding:0.75rem; border-bottom:1px solid #eee;">${item.lighting_intensity || '-'}</td>
                        <td style="padding:0.75rem; border-bottom:1px solid #eee;">${item.note || '-'}</td>
                        ${actionTd}
                    </tr>
                `;
            });
            updateAdminUI();
        } catch (e) {
            tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:1rem;color:red;">Error loading data</td></tr>`;
        }
    }
    window.loadMIS = loadMIS;

    async function loadDimension() {
        const tbody = document.getElementById('tbody-dim');
        if (!currentProject) return;
        try {
            const res = await fetch(`/api/data/dimension?project_id=${currentProject.id}`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` } });
            if (!res.ok) throw new Error();
            const data = await res.json();

            dimDataMap = {};
            tbody.innerHTML = '';

            const isAdmin = currentUser && currentUser.role === 'admin';
            let colSpan = isAdmin ? 13 : 12;
            if (data.length === 0) tbody.innerHTML = `<tr><td colspan="${colSpan}" style="text-align:center;padding:1rem;">No data</td></tr>`;

            data.forEach((item, index) => {
                dimDataMap[item.id] = item;

                let actionTd = '';
                if (isAdmin) {
                    actionTd = `<td class="admin-only" style="padding:0.4rem 0.75rem; border-bottom:1px solid #eee; vertical-align:middle;">
                        <div style="display:flex; gap:0.4rem;">
                            <button class="btn" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;" onclick="openModal('modal-dim', ${item.id})"><i class="fa-solid fa-pen-to-square"></i></button>
                            <button class="btn" style="padding: 0.25rem 0.5rem; font-size: 0.75rem; background-color: #fee2e2; color: #dc2626;" onclick="deleteItem('dim', ${item.id})"><i class="fa-solid fa-trash"></i></button>
                        </div>
                    </td>`;
                }

                const noDisplay = index + 1;

                tbody.innerHTML += `
                    <tr style="font-size: 0.82rem; transition: background 0.1s; border-bottom: 1px solid #f1f5f9;">
                        <td style="padding:0.4rem 0.75rem; text-align:center; color: #94a3b8;">${noDisplay}</td>
                        <td style="padding:0.4rem 0.75rem; font-weight:500; width: 60px;">${item.spc || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; font-weight:700; color:#2563eb; width: 80px;">${item.fai_no || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; max-width:180px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${item.description || ''}">${item.description || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; text-align:center; font-weight:600; color: #1e293b; width: 80px;">${item.nominal || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; text-align:center; color:#10b981; font-weight:bold; width: 70px;">${item.tol_plus || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; text-align:center; color:#ef4444; font-weight:bold; width: 70px;">${item.tol_minus || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; font-size: 0.75rem; color: #475569; width: 120px;">${item.inspection_method || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; text-align:center; background-color: #f8fafc; width: 80px; font-weight:500;">${item.usl || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; text-align:center; background-color: #f8fafc; width: 80px; font-weight:500;">${item.lsl || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; text-align:center; width: 80px;">${item.target_cpk || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; font-style:italic; color:#94a3b8; font-size: 0.75rem;">${item.note || '-'}</td>
                        ${actionTd}
                    </tr>
                `;
            });
            updateAdminUI();
        } catch (e) {
            tbody.innerHTML = `<tr><td colspan="14" style="text-align:center;padding:1rem;color:red;">Error loading data</td></tr>`;
        }
    }
    window.loadDimension = loadDimension;

    const formMis = document.getElementById('form-mis');
    if (formMis) {
        formMis.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!isAdminUser()) {
                alert('Chỉ tài khoản admin mới được phép chỉnh sửa dữ liệu.');
                return;
            }
            const id = document.getElementById('mis_id').value;
            const formData = new FormData();
            formData.append('item_no', document.getElementById('mis_no').value);
            formData.append('defect_mode', document.getElementById('mis_defect').value);
            formData.append('ers_spec', document.getElementById('mis_ers').value);
            formData.append('avi_spec', document.getElementById('mis_avi').value);
            formData.append('method', document.getElementById('mis_method').value);
            formData.append('lighting_intensity', document.getElementById('mis_lighting').value);
            formData.append('note', document.getElementById('mis_note').value);
            if (!id) formData.append('project_id', currentProject.id);

            // Include annotations
            if (typeof getAnnotationsJSON === 'function') {
                formData.append('annotations_ok', getAnnotationsJSON('ok'));
                formData.append('annotations_ng', getAnnotationsJSON('ng'));
            }

            const imgOk = document.getElementById('mis_img_ok').files[0];
            const imgNg = document.getElementById('mis_img_ng').files[0];
            if (imgOk) formData.append('image_ok', imgOk);
            if (imgNg) formData.append('image_ng', imgNg);

            let url = '/api/admin/cosmetic/mis';
            let method = 'POST';
            if (id) {
                url += `/${id}`;
                method = 'PUT';
            }

            try {
                const res = await fetch(url, {
                    method: method,
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` },
                    body: formData
                });
                if (res.ok) {
                    alert('Lưu dữ liệu thành công!');
                    closeModal('modal-mis');
                    formMis.reset();
                    loadMIS();
                } else if (res.status === 401) {
                    alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
                    localStorage.removeItem('access_token');
                    location.reload();
                } else {
                    const data = await res.json();
                    alert(data.detail || 'Lỗi khi lưu dữ liệu');
                }
            } catch (e) {
                alert('Lỗi kết nối máy chủ');
            }
        });
    }

    const formDim = document.getElementById('form-dim');
    if (formDim) {
        formDim.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!isAdminUser()) {
                alert('Chỉ tài khoản admin mới được phép chỉnh sửa dữ liệu.');
                return;
            }
            const id = document.getElementById('dim_id').value;
            const payload = {
                spc: document.getElementById('dim_spc').value,
                fai_no: document.getElementById('dim_fai').value,
                description: document.getElementById('dim_desc').value,
                target_cpk: document.getElementById('dim_target_cpk').value,
                dimension_type: document.getElementById('dim_type').value,
                nominal: document.getElementById('dim_nominal').value,
                inspection_method: document.getElementById('dim_method').value,
                tol_plus: document.getElementById('dim_tol_plus').value,
                tol_minus: document.getElementById('dim_tol_minus').value,
                usl: document.getElementById('dim_usl').value,
                lsl: document.getElementById('dim_lsl').value,
                note: document.getElementById('dim_note').value,
                project_id: currentProject.id
            };

            let url = '/api/admin/dimension';
            let method = 'POST';
            if (id) {
                url += `/${id}`;
                method = 'PUT';
            }

            try {
                const res = await fetch(url, {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                    },
                    body: JSON.stringify(payload)
                });
                if (res.ok) {
                    alert('Lưu dữ liệu thành công!');
                    closeModal('modal-dim');
                    formDim.reset();
                    loadDimension();
                } else {
                    const data = await res.json();
                    alert(data.detail || 'Lỗi khi lưu dữ liệu');
                }
            } catch (e) {
                alert('Lỗi kết nối máy chủ');
            }
        });
    }

    async function loadFunction() {
        const tbody = document.getElementById('tbody-func');
        if (!tbody || !currentProject) return;
        try {
            const res = await fetch(`/api/data/function?project_id=${currentProject.id}`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` } });
            if (!res.ok) throw new Error();
            const data = await res.json();

            funcDataMap = {};
            tbody.innerHTML = '';

            const isAdmin = currentUser && currentUser.role === 'admin';
            let colSpan = isAdmin ? 11 : 10;
            if (data.length === 0) tbody.innerHTML = `<tr><td colspan="${colSpan}" style="text-align:center;padding:1rem;">No data</td></tr>`;

            data.forEach((item, index) => {
                funcDataMap[item.id] = item;

                let actionTd = '';
                if (isAdmin) {
                    actionTd = `<td class="admin-only" style="padding:0.4rem 0.75rem; border-bottom:1px solid #eee; vertical-align:middle;">
                        <div style="display:flex; gap:0.4rem;">
                            <button class="btn" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;" onclick="openModal('modal-func', ${item.id})"><i class="fa-solid fa-pen-to-square"></i></button>
                            <button class="btn" style="padding: 0.25rem 0.5rem; font-size: 0.75rem; background-color: #fee2e2; color: #dc2626;" onclick="deleteItem('func', ${item.id})"><i class="fa-solid fa-trash"></i></button>
                        </div>
                    </td>`;
                }

                const noDisplay = item.item_no || (index + 1);

                tbody.innerHTML += `
                    <tr style="font-size: 0.82rem; transition: background 0.1s; border-bottom: 1px solid #f1f5f9;">
                        <td style="padding:0.4rem 0.75rem; text-align:center; color: #94a3b8;">${noDisplay}</td>
                        <td style="padding:0.4rem 0.75rem; max-width:180px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${item.description || ''}">${item.description || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; text-align:center; font-weight:600; color: #1e293b;">${item.nominal || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; text-align:center; color:#10b981; font-weight:bold;">${item.tol_plus || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; text-align:center; color:#ef4444; font-weight:bold;">${item.tol_minus || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; font-size: 0.75rem; color: #475569;">${item.inspection_method || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; text-align:center; background-color: #f8fafc; font-weight:500;">${item.usl || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; text-align:center; background-color: #f8fafc; font-weight:500;">${item.lsl || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; text-align:center;">${item.target_cpk || '-'}</td>
                        <td style="padding:0.4rem 0.75rem; font-style:italic; color:#94a3b8; font-size: 0.75rem;">${item.note || '-'}</td>
                        ${actionTd}
                    </tr>
                `;
            });
            updateAdminUI();
        } catch (e) {
            tbody.innerHTML = `<tr><td colspan="11" style="text-align:center;padding:1rem;color:red;">Error loading data</td></tr>`;
        }
    }
    window.loadFunction = loadFunction;

    const formFunc = document.getElementById('form-func');
    if (formFunc) {
        formFunc.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!isAdminUser()) {
                alert('Chỉ tài khoản admin mới được phép chỉnh sửa dữ liệu.');
                return;
            }
            const id = document.getElementById('func_id').value;
            const payload = {
                item_no: document.getElementById('func_no').value,
                description: document.getElementById('func_desc').value,
                target_cpk: document.getElementById('func_target_cpk').value,
                nominal: document.getElementById('func_nominal').value,
                tol_plus: document.getElementById('func_tol_plus').value,
                tol_minus: document.getElementById('func_tol_minus').value,
                inspection_method: document.getElementById('func_method').value,
                usl: document.getElementById('func_usl').value,
                lsl: document.getElementById('func_lsl').value,
                note: document.getElementById('func_note').value,
                project_id: currentProject.id
            };

            let url = '/api/admin/function';
            let method = 'POST';
            if (id) {
                url += `/${id}`;
                method = 'PUT';
            }

            try {
                const res = await fetch(url, {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                    },
                    body: JSON.stringify(payload)
                });
                if (res.ok) {
                    alert('Lưu dữ liệu thành công!');
                    closeModal('modal-func');
                    formFunc.reset();
                    loadFunction();
                } else {
                    const data = await res.json();
                    alert(data.detail || 'Lỗi khi lưu dữ liệu');
                }
            } catch (e) {
                alert('Lỗi kết nối máy chủ');
            }
        });
    }

    async function loadUsers() {
        const tbody = document.getElementById('tbody-users');
        if (!tbody) return;
        try {
            const res = await fetch('/api/admin/users', { headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` } });
            if (!res.ok) throw new Error();
            const users = await res.json();

            renderUsers(users);

            // Setup search
            const searchInput = document.getElementById('user-search');
            if (searchInput) {
                searchInput.addEventListener('input', (e) => {
                    const term = e.target.value.toLowerCase();
                    const filtered = users.filter(u =>
                        u.username.toLowerCase().includes(term) ||
                        (u.full_name && u.full_name.toLowerCase().includes(term)) ||
                        (u.department && u.department.toLowerCase().includes(term))
                    );
                    renderUsers(filtered);
                });
            }
        } catch (e) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:1rem;color:red;">Lỗi tải danh sách người dùng</td></tr>`;
        }
    }

    function renderUsers(users) {
        const tbody = document.getElementById('tbody-users');
        if (!tbody) return;
        tbody.innerHTML = '';

        users.forEach(user => {
            const roleBadge = `<span class="badge badge-${user.role}">${user.role}</span>`;
            const statusBadge = (user.role === 'user' || user.role === 'admin') ?
                `<span class="badge badge-active"><i class="fa-solid fa-check" style="margin-right:6px;"></i>Đã active</span>` :
                `<span class="badge badge-pending"><i class="fa-solid fa-lock" style="margin-right:6px;"></i>Chưa active</span>`;

            let actionButtons = '';
            if (user.role === 'pending') {
                actionButtons = `
                    <button class="btn btn-primary" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;" onclick="approveUser('${user.username}')">
                        <i class="fa-solid fa-check"></i> Duyệt
                    </button>
                `;
            }

            if (user.username !== currentUser.username && user.username !== 'haoka') {
                actionButtons += `
                    <button class="btn" style="padding: 0.3rem 0.6rem; font-size: 0.8rem; background-color: #fee2e2; color: #dc2626;" onclick="deleteUser('${user.username}')">
                        <i class="fa-solid fa-trash"></i> Xóa
                    </button>
                `;
            }

            tbody.innerHTML += `
                <tr>
                    <td style="padding:0.75rem; border-bottom:1px solid #eee;">${user.username}</td>
                    <td style="padding:0.75rem; border-bottom:1px solid #eee;">${user.full_name || '-'}</td>
                    <td style="padding:0.75rem; border-bottom:1px solid #eee;">${user.department || '-'}</td>
                    <td style="padding:0.75rem; border-bottom:1px solid #eee;">${roleBadge}</td>
                    <td style="padding:0.75rem; border-bottom:1px solid #eee;">${statusBadge}</td>
                    <td style="padding:0.75rem; border-bottom:1px solid #eee; display:flex; gap:0.5rem;">${actionButtons}</td>
                </tr>
            `;
        });
    }

    window.approveUser = async function (username) {
        if (!confirm(`Bạn có chắc muốn phê duyệt cho user "${username}" không?`)) return;
        try {
            const res = await fetch(`/api/admin/approve_user/${username}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` }
            });
            if (res.ok) {
                alert('Phê duyệt thành công!');
                loadUsers();
            } else {
                const data = await res.json();
                alert(data.detail || 'Lỗi khi phê duyệt');
            }
        } catch (e) {
            alert('Lỗi kết nối máy chủ');
        }
    };

    window.deleteUser = async function (username) {
        if (!confirm(`Bạn có chắc muốn xóa user "${username}" không? Thao tác này không thể hoàn tác.`)) return;
        try {
            const res = await fetch(`/api/admin/delete_user/${username}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` }
            });
            if (res.ok) {
                alert('Xóa người dùng thành công!');
                loadUsers();
            } else {
                const data = await res.json();
                alert(data.detail || 'Lỗi khi xóa người dùng');
            }
        } catch (e) {
            alert('Lỗi kết nối máy chủ');
        }
    };

    const formProject = document.getElementById('form-project-settings');
    if (formProject) {
        formProject.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!currentProject) {
                alert('Vui lòng chọn dự án trước khi cập nhật');
                return;
            }

            const newName = document.getElementById('project-name').value;
            const newDesc = document.getElementById('project-desc').value;

            try {
                const res = await fetch(`/api/admin/projects/${currentProject.id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                    },
                    body: JSON.stringify({ name: newName, description: newDesc })
                });

                if (res.ok) {
                    alert('Cập nhật thông tin dự án thành công!');
                    await loadProjects(currentProject.id); // Reload and select updated project
                    if (currentUser && currentUser.role === 'admin') loadProjectsTable(); // Reload settings table
                } else {
                    const data = await res.json();
                    alert(data.detail || 'Lỗi khi cập nhật dự án');
                }
            } catch (e) {
                alert('Lỗi kết nối máy chủ khi lưu dự án');
            }
        });
    }

    // Project Settings Management Functions
    async function loadProjectsTable() {
        const tbody = document.getElementById('tbody-projects');
        if (!tbody) return;
        try {
            const token = localStorage.getItem('access_token');
            const res = await fetch('/api/projects', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) {
                let errText = `HTTP error! status: ${res.status}`;
                try {
                    const errData = await res.json();
                    errText = errData.detail || JSON.stringify(errData);
                } catch (_) {
                    try { errText = await res.text(); } catch (_) { }
                }
                throw new Error(errText);
            }
            const data = await res.json();

            projectDataMap = {};
            tbody.innerHTML = '';

            if (data.length === 0) tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:1rem;">Không có dự án nào</td></tr>`;

            data.forEach((item, index) => {
                projectDataMap[item.id] = item;

                let actionTd = '';
                if (currentUser && currentUser.role === 'admin') {
                    actionTd = `<td style="padding:0.75rem; border-bottom:1px solid #eee; display:flex; gap:0.5rem;">
                        <button class="btn" style="padding: 0.3rem 0.6rem; font-size: 0.85rem;" onclick="editProject(${item.id})"><i class="fa-solid fa-pen-to-square"></i> Sửa</button>
                        <button class="btn" style="padding: 0.3rem 0.6rem; font-size: 0.85rem; background-color: #fee2e2; color: #dc2626;" onclick="deleteProject(${item.id})"><i class="fa-solid fa-trash"></i> Xóa</button>
                    </td>`;
                }

                tbody.innerHTML += `
                    <tr>
                        <td style="padding:0.75rem; border-bottom:1px solid #eee;">${item.id}</td>
                        <td style="padding:0.75rem; border-bottom:1px solid #eee; font-weight: 600;">${item.name}</td>
                        <td style="padding:0.75rem; border-bottom:1px solid #eee;">${item.description || '-'}</td>
                        ${actionTd}
                    </tr>
                `;
            });
        } catch (e) {
            console.error("Error loading projects:", e);
            tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:1rem;color:red;">Lỗi tải danh sách dự án: ${e.message}</td></tr>`;
        }
    }

    const formProjectForm = document.getElementById('form-project-form');
    if (formProjectForm) {
        formProjectForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!isAdminUser()) {
                alert('Chỉ tài khoản admin mới được phép chỉnh sửa dữ liệu.');
                return;
            }
            const id = document.getElementById('project-id').value;
            const name = document.getElementById('project-name-input').value;
            const description = document.getElementById('project-desc-input').value;

            const payload = {
                name: name,
                description: description
            };

            let url = '/api/admin/projects';
            let method = 'POST';
            if (id) {
                url += `/${id}`;
                method = 'PUT';
            }

            try {
                const res = await fetch(url, {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                    },
                    body: JSON.stringify(payload)
                });
                if (res.ok) {
                    const savedProj = await res.json();
                    alert('Lưu dự án thành công!');
                    closeModal('modal-project-form');
                    formProjectForm.reset();
                    if (currentUser && currentUser.role === 'admin') {
                        loadProjectsTable();
                    }
                    await loadProjects(savedProj.id); // Reload and select the new/updated project
                } else {
                    const err = await res.json();
                    alert('Lỗi từ Server: ' + (err.detail || 'Không xác định'));
                }
            } catch (e) {
                console.error('Full Error Detail:', e);
                alert('Lỗi nghiêm trọng: Không thể kết nối tới Server.');
            }
        });
    }

    window.editProject = function (projectId) {
        if (!isAdminUser()) {
            alert('Chỉ tài khoản admin mới được phép chỉnh sửa dữ liệu.');
            return;
        }
        openModal('modal-project-form', projectId);
    };

    window.deleteProject = async function (projectId) {
        if (!isAdminUser()) {
            alert('Chỉ tài khoản admin mới được phép xóa dữ liệu.');
            return;
        }

        const project = projectDataMap[projectId];
        if (!project) return;

        if (!confirm(`Bạn có chắc muốn xóa dự án "${project.name}" không? Thao tác này không thể hoàn tác.`)) return;

        try {
            const res = await fetch(`/api/admin/projects/${projectId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` }
            });
            if (res.ok) {
                alert('Xóa dự án thành công!');
                if (currentUser && currentUser.role === 'admin') loadProjectsTable();
                await loadProjects();
            } else {
                const data = await res.json();
                alert(data.detail || 'Lỗi khi xóa dự án');
            }
        } catch (e) {
            alert('Lỗi kết nối máy chủ');
        }
    };
});
