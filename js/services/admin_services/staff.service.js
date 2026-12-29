

import { get, create, update, remove, cache_data } from "../../database/db.js";

// Bursary services
const createBursar = async (newData, callback) => {

    await create('/bursary/new', newData, (err, data) => {
        if (err) return callback(err, null);

        return callback(null, data);
    })
}

const getAllBursars = async (callback) => {

    return cache_data('bursary:all', async () => {

        const data = await get('/bursary/all', (err, data) => {

            if (err) return callback(err);

            return data.data;
        })

        return data;
    })
}

const updateBursar = async (id, newData, callback) => {

    await update(`/bursary/${id}`, newData, (err, data) => {

        if (err) return callback(err, null);

        return callback(null, data);
    })
}

const removeBursar = async (id, callback) => {

    await remove(`/bursary/${id}`, (err, data) => {

        if (err) return callback(err, null);

        return callback(null, data);
    })
}

// Teacher services
const createPrincipal = async (newData, callback) => {

    await create('/principal/new', newData, (err, data) => {
        if (err) return callback(err, null);

        return callback(null, data);
    })
}

const getAllPrincipals = async (callback) => {

    return cache_data('principal:all', async () => {

        const data = await get('/teacher/all', (err, data) => {

            if (err) return callback(err);

            return data.data;
        })

        return data;
    })
}

const updatePrincipal = async (id, newData, callback) => {

    await update(`/principal/${id}`, newData, (err, data) => {

        if (err) return callback(err, null);

        return callback(null, data);
    })
}

const removePrincipal = async (id, callback) => {

    await remove(`/principal/${id}`, (err, data) => {

        if (err) return callback(err, null);

        return callback(null, data);
    })
}

// Teacher services
const createTeacher = async (newData, callback) => {

    await create('/teacher/new', newData, (err, data) => {
        if (err) return callback(err, null);

        return callback(null, data);
    })
}

const getAllTeachers = async (callback) => {

    return cache_data('teacher:all', async () => {

        const data = await get('/teacher/all', (err, data) => {

            if (err) return callback(err);

            return data.data;
        })

        return data;
    })
}

const updateTeacher = async (id, newData, callback) => {

    await update(`/teacher/${id}`, newData, (err, data) => {

        if (err) return callback(err, null);

        return callback(null, data);
    })
}

const removeTeacher = async (id, callback) => {

    await remove(`/teacher/${id}`, (err, data) => {

        if (err) return callback(err, null);

        return callback(null, data);
    })
}

export {
    createBursar, getAllBursars, updateBursar, removeBursar,
    createPrincipal, getAllPrincipals, updatePrincipal, removePrincipal,
    createTeacher, getAllTeachers, updateTeacher, removeTeacher
};