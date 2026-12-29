import { cache_data, get } from "../../database/db.js"

export default async function getWardAttendance(callback) {

    return cache_data('attendance:all', async () => {

        const data = await get('/attendance/guardian', (err, data) => {

            if (err) callback(err);

            return data;
        })

        return data;
    })
}