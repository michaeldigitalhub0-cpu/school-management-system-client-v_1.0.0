import { cache_data, get } from "../../database/db.js"

const getWards = async (callback) => {

    return cache_data('guardian:wards', async () => {

        const data = await get('/student/guardian/ward', (err, data) => {

            if (err) return callback(err);

            return data;
        })

        return data
    })
}

const getWardsAttendance = async (callback, student_id) => {

    return cache_data(`guardian:ward_${student_id}_attendance`, async () => {

        const data = await get(`/attendance/guardian/ward?id=${student_id}`, (err, data) => {

            if (err) return callback(err);

            return data;
        })

        return data.data;
    })
}

const getClassDetails = async (callback, student_id) => {

    return cache_data(`guardian:ward_${student_id}_class`, async () => {

        const data = await get(`/class/guardian/ward?id=${student_id}`, (err, data) => {

            if (err) return callback(err);

            return data;
        })

        return data.data;
    })
}

const getWardsTimetable = async (callback, student_id) => {

    return cache_data(`guardian:ward_${student_id}_timetable`, async () => {

        const data = await get(`/timetable/guardian/ward/today?id=${student_id}`, (err, data) => {

            if (err) return callback(err);

            return data.data;
        })

        return data;
    })
}

const getWardsFormteacher = async (callback) => {

    return cache_data('guardian:wards_attendance', async () => {

        const data = await get('/dashboard/guardian/ward/form_teacher', (err, data) => {

            if (err) return callback(err);

            return data;
        })

        return data;
    })
}

const getRecentAnnouncements = async (callback) => {

    return cache_data('guardian:announcements', async () => {

        const data = await get('/announcement/guardian/all?limit=3', (err, data) => {

            if (err) return callback(err);

            return data;
        })

        return data.data;
    })
}

export {
    getWards,
    getWardsAttendance,
    getClassDetails,
    getWardsFormteacher,
    getRecentAnnouncements,
    getWardsTimetable
}