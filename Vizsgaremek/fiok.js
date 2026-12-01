(() => {
    const { api, element, setStatus, sizeLabels, activityLabels } = window.PetFit;
    const { withUser, reportError } = window.PetFitAccount;
    const status = document.querySelector('#page-status');
    const profiles = document.querySelector('#pet-profiles');
    const list = document.querySelector('#pet-list');
    const active = document.querySelector('#active-pet');
    const editor = document.querySelector('#pet-editor');
    const form = document.querySelector('#pet-form');
    const logout = document.querySelector('#logout');
    const species = { dog: 'Kutya', cat: 'Macska', reptile: 'Hüllő', fish: 'Hal', rodent: 'Rágcsáló' };
    const weight = new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 3 });
    let activeId = null;
    let editedId = null;
    let busy = false;

    function action(text, handler) {
        const button = element('button', 'button', text);
        button.type = 'button';
        button.addEventListener('click', handler);
        return button;
    }

    function edit(pet) {
        if (busy) return;
        editedId = pet?.id ?? null;
        document.querySelector('#pet-form-heading').textContent = pet ? 'Kisállat szerkesztése' : 'Új kisállat';
        form.reset();
        if (pet) {
            for (const control of form.elements) {
                if (control.name && pet[control.name] !== undefined) control.value = pet[control.name];
            }
        }
        editor.hidden = false;
        form.elements.namedItem('name').focus();
    }

    function petRow(pet) {
        const row = element('li', 'customer-row');
        row.dataset.petId = pet.id;
        const description = [species[pet.species], pet.breed, `${weight.format(Number(pet.weight))} kg`, sizeLabels[pet.size]];
        const options = element('div', 'customer-actions');
        options.append(action('Szerkesztés', () => edit(pet)), action('Törlés', () => {
            if (!busy && window.confirm(`Törlöd ${pet.name} profilját?`)) {
                mutate(async () => {
                    await api(`/api/pets/${pet.id}`, { method: 'DELETE' });
                    if (editedId === pet.id) editor.hidden = true;
                }, 'A kisállatprofil törölve.');
            }
        }));
        row.append(element('h3', '', pet.name), element('p', '', description.filter(Boolean).join(' · ')),
            element('p', 'customer-subtle', `Aktivitás: ${activityLabels[pet.activity_level]}`));
        if (pet.id === activeId) row.append(element('p', 'customer-subtle', 'Aktív profil'));
        row.append(options);
        return row;
    }

    async function refresh() {
        const { pets, active_pet_id } = await api('/api/pets');
        activeId = active_pet_id;
        active.length = 1;
        for (const pet of pets) active.add(new Option(pet.name, pet.id));
        active.value = activeId ?? '';
        active.disabled = pets.length === 0;
        list.replaceChildren(...pets.map(petRow));
        document.querySelector('#pets-empty').hidden = pets.length !== 0;
    }

    async function mutate(work, message) {
        if (busy) return;
        busy = true;
        const controls = [...document.querySelectorAll('#pet-profiles button, #pet-form button, #active-pet')];
        const enabled = controls.filter(control => !control.disabled);
        enabled.forEach(control => { control.disabled = true; });
        try {
            await work();
            await refresh();
            setStatus(status, message, 'success');
        } catch (error) {
            active.value = activeId ?? '';
            reportError(status, error);
        } finally {
            busy = false;
            enabled.filter(control => control !== active).forEach(control => { control.disabled = false; });
            active.disabled = active.options.length <= 1;
        }
    }

    document.querySelector('#add-pet').addEventListener('click', () => edit());
    document.querySelector('#cancel-pet').addEventListener('click', () => {
        editor.hidden = true;
        document.querySelector('#add-pet').focus();
    });
    active.addEventListener('change', () => {
        const petId = active.value ? Number(active.value) : null;
        mutate(() => api('/api/pets/active', { method: 'PUT', body: { pet_id: petId } }),
            petId ? 'Az aktív kisállat beállítva.' : 'Az aktív kisállat kijelölése törölve.');
    });
    form.addEventListener('submit', event => {
        event.preventDefault();
        const id = editedId;
        const body = Object.fromEntries(new FormData(form));
        mutate(async () => {
            await api(id ? `/api/pets/${id}` : '/api/pets', { method: id ? 'PUT' : 'POST', body });
            editor.hidden = true;
            document.querySelector('#add-pet').focus();
        }, id ? 'A kisállatprofil frissítve.' : 'A kisállatprofil létrejött.');
    });
    logout.addEventListener('click', async () => {
        logout.disabled = true;
        try {
            await api('/api/auth/logout', { method: 'POST' });
            location.replace('/index.html');
        } catch (error) {
            reportError(status, error);
            logout.disabled = false;
        }
    });

    withUser(async user => {
        const identity = document.querySelector('#account-identity');
        identity.textContent = [user.username, user.email].filter(Boolean).join(' · ');
        identity.hidden = false;
        logout.hidden = false;
        const today = new Date();
        const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000);
        form.elements.namedItem('birth_date').max = localDate.toISOString().slice(0, 10);
        setStatus(status, 'Kisállatok betöltése…', 'loading');
        await refresh();
        setStatus(status);
        profiles.hidden = false;
    });
})();
