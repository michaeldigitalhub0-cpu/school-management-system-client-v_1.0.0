import { cache_data, get } from "../../database/db.js"

export default async function getAnnouncements(callback) {

    return cache_data('announcements:all', async () => {

        const data = await get('/announcement/guardian/all', (err, data) => {

            if (err) callback(err);

            return data;
        });

        return data;
    })
}